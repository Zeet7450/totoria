import { NextResponse } from 'next/server';
import { getSessionUser, isValidDeviceKey } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { computeDynamicRoute } from '@/lib/route-optimizer';
import { subscribeSse, type SseMessage } from '@/lib/sse-bus';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function formatSseFrame(message: SseMessage): string {
  return `event: ${message.event}\ndata: ${JSON.stringify({
    ...((typeof message.data === 'object' && message.data !== null) ? message.data : { value: message.data }),
    timestamp: message.timestamp,
  })}\n\n`;
}

export async function GET(req: Request) {
  const isDevice = isValidDeviceKey(req);
  const user = isDevice ? null : await getSessionUser();
  if (!isDevice && !user) {
    return NextResponse.json(
      { error: 'Autentikasi diperlukan untuk membuka stream SSE.' },
      { status: 401 },
    );
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const shouldDeliverToSubscriber = (msg: SseMessage): boolean => {
    // Only RT, TRUK, and IoT devices receive all compliance_alert payloads.
    // WARGA only receives hub pickup triggers or alerts belonging to their own userId.
    if (msg.event !== 'compliance_alert' || isDevice || user?.role === 'RT' || user?.role === 'TRUK') {
      return true;
    }
    if (typeof msg.data !== 'object' || msg.data === null) {
      return false;
    }
    const payload = msg.data as { type?: string; userId?: string };
    if (payload.type === 'HUB_PICKUP_TRIGGERED') {
      return true;
    }
    return Boolean(user?.id && payload.userId === user.id);
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const safeEnqueue = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Stream already closed by client
        }
      };

      safeEnqueue(': connected\n\n');

      // Kirim snapshot rute dinamis awal saat koneksi SSE terbuka
      try {
        const hubs = await prisma.microHub.findMany({
          where: { isActive: true },
          include: { compartments: true },
        });
        const initialRoute = computeDynamicRoute(hubs);
        safeEnqueue(
          formatSseFrame({
            event: 'route_update',
            data: initialRoute,
            timestamp: new Date().toISOString(),
          }),
        );
      } catch {
        // Ignore initial snapshot error; live events still flow
      }

      unsubscribe = subscribeSse((msg) => {
        if (!shouldDeliverToSubscriber(msg)) return;
        safeEnqueue(formatSseFrame(msg));
      });

      heartbeat = setInterval(() => {
        safeEnqueue(`: ping ${Date.now()}\n\n`);
      }, 20_000);

      req.signal.addEventListener('abort', () => {
        if (heartbeat) clearInterval(heartbeat);
        if (unsubscribe) unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      if (unsubscribe) unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
