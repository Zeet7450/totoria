import { timingSafeEqual } from 'node:crypto';
import NextAuth, { type NextAuthConfig } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from './prisma';

export type UserRole = 'WARGA' | 'RT' | 'TRUK';

const VALID_ROLES: readonly UserRole[] = ['WARGA', 'RT', 'TRUK'];

function normalizeRole(role: string | null | undefined): UserRole {
  if (role && (VALID_ROLES as readonly string[]).includes(role)) {
    return role as UserRole;
  }
  return 'WARGA';
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const providers: NextAuthConfig['providers'] = [
  Credentials({
    name: 'Email & Password',
    credentials: {
      email: { label: 'Email', type: 'email' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(rawCredentials) {
      const parsed = credentialsSchema.safeParse(rawCredentials);
      if (!parsed.success) return null;

      const email = parsed.data.email.trim().toLowerCase();
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !user.passwordHash) return null;

      const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: normalizeRole(user.role),
      };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  );
}

export const authConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
  },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google' && user.email) {
        const email = user.email.toLowerCase();
        const existing = await prisma.user.findUnique({ where: { email } });
        if (!existing) {
          const created = await prisma.user.create({
            data: {
              email,
              name: user.name ?? email.split('@')[0] ?? 'Warga Totoria',
              googleId: account.providerAccountId,
              role: 'WARGA',
            },
          });
          user.id = created.id;
          user.role = normalizeRole(created.role);
        } else {
          if (!existing.googleId) {
            await prisma.user.update({
              where: { id: existing.id },
              data: { googleId: account.providerAccountId },
            });
          }
          user.id = existing.id;
          user.role = normalizeRole(existing.role);
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = normalizeRole(user.role);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === 'string' ? token.id : '';
        session.user.role = normalizeRole(typeof token.role === 'string' ? token.role : undefined);
      }
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

/**
 * Mengambil sesi pengguna aktif dari Auth.js (JWT strategy).
 * Mengembalikan null bila tidak ada sesi valid.
 */
export async function getSessionUser(): Promise<AuthSessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? '',
    name: session.user.name ?? '',
    role: normalizeRole(session.user.role),
  };
}

/**
 * Memverifikasi header x-device-key perangkat IoT (ESP32) menggunakan timingSafeEqual
 * untuk mencegah timing side-channel attack.
 */
export function isValidDeviceKey(req: Request): boolean {
  const expected = process.env.IOT_DEVICE_KEY;
  if (!expected) return false;
  const provided = req.headers.get('x-device-key');
  if (!provided) return false;

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}

export type RoleGuardResult =
  | { ok: true; user: AuthSessionUser }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Guard RBAC standar untuk Route Handler API.
 * Mengembalikan 401 jika belum login, atau 403 jika role pengguna tidak termasuk allowedRoles.
 */
export async function requireRole(allowedRoles: readonly UserRole[]): Promise<RoleGuardResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, status: 401, error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      ok: false,
      status: 403,
      error: `Akses ditolak. Endpoint ini khusus role: ${allowedRoles.join(', ')}.`,
    };
  }
  return { ok: true, user };
}
