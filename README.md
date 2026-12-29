# Totoria

Totoria adalah aplikasi web dan mobile-first untuk pemilahan sampah dari sumber, pemantauan kepatuhan pengolahan organik rumah tangga, dan optimasi rute armada angkut. Sistem ini mengacu pada ketentuan **Instruksi Gubernur (Ingub) DKI Jakarta No. 5 Tahun 2026**.

**Live Demo:** https://totoria.vercel.app

Area simulasi mencakup **129 Micro-Hub** (**516 kompartemen**) di **13 komplek perumahan tapak Kecamatan Kelapa Gading, Jakarta Utara**, dengan studi kasus pilot **RW 017 / Komplek Kelapa Nias I sampai XIII** (`H1` sampai `H12`). Seluruh data operasional disimpan pada database cloud **Neon PostgreSQL** melalui Prisma ORM.

## Cara kerja sistem

```mermaid
flowchart TD
    W["Warga (/warga): Setor QR 4 Kompartemen & Foto Bukti Organik"] --> V["Validasi Server (Geofence Kelapa Gading, SHA-256, Gemini Vision Opsional)"]
    V --> DB[("Neon PostgreSQL (11 Tabel)")]
    V --> RT["Pengurus RT (/rt): Audit Foto Organik & Sanksi Berjenjang / Izin Bepergian"]
    RT --> DB

    SIM["Simulator IoT (/simulator): Ubah Sensor 4 Slot & Kecepatan Truk"] --> DB
    DB --> OPT["Optimasi 4 Truk Zona (Hub >= 80% atau Organik >= 48 Jam)"]
    OPT --> OSRM["Rute Jalan Asli OSRM & Dashboard Armada (/truk)"]
    DB --> SSE["Siaran Real-Time SSE (/api/stream)"]
    SSE --> LIVE["Pembaruan Langsung di /warga, /rt, dan /truk"]
```

## Fitur utama

- **Peta 13 komplek Kelapa Gading:** Menampilkan 129 Micro-Hub di Kelapa Nias I-XIII, Janur Asri dan Elok, Bukit Gading Villa, Komplek Kodamar, Villa Gading Indah, Gading Kirana, Kelapa Hibrida, Kelapa Lilin dan Gading Indah, Kelapa Puan dan Janur Kuning, Kelapa Cengkir, Kelapa Kopyor, Kelapa Molek dan Gading Kusuma, serta Pegangsaan Indah. Tersedia toggle *Batas Demo* untuk melihat batas pilot RW 017 dan sekat Kali Betik.
- **4 kompartemen independen (Ingub DKI No. 5/2026):** Setiap Micro-Hub melacak persentase dan berat secara terpisah untuk **Organik (Hijau)**, **Anorganik (Kuning)**, **B3 (Merah)**, dan **Residu (Abu-abu)** dengan total 516 kompartemen.
- **Verifikasi pengolahan organik:** Kamera dalam aplikasi, pengecekan geofence Kelapa Gading, hash SHA-256 anti-duplikat, adapter opsional Gemini Vision, galeri 12 dokumentasi pengolahan rumah tangga (`Komposter`, `Biopori`, `Maggot`), serta antrean tinjauan RT.
- **Kepatuhan dan izin bepergian:** Alur status rumah tangga (`PATUH`, `SP1`, `REVIEW_RT`, `DENDA_100K`, `DENDA_200K`) dilengkapi fitur **Izin Bepergian** agar warga yang sedang keluar kota tidak terkena penalti otomatis.
- **Armada 4 truk OSRM dan simulator dark mode:** Empat truk zona (`TRK-01` sampai `TRK-04`) berbagi seluruh 129 hub mengikuti rute jalan aspal lewat proxy OSRM (`/api/route-geometry`). Halaman `/simulator` (khusus peran `RT` dan `TRUK`) dapat mengubah isi sensor dan kecepatan truk secara langsung melalui SSE (`/api/stream`).
- **Keamanan akun dan audit profil:** Hash password bcrypt, sesi JWT HttpOnly Auth.js v5, OTP email 6 digit dengan HMAC-SHA256 (berlaku 5 menit, maksimal 3 kali permintaan per 6 jam), serta pencatatan riwayat perubahan nama/alamat/RT/RW pada dashboard RT.

## Teknologi yang digunakan

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Tampilan & Peta:** Tailwind CSS v3, Leaflet, `driver.js` (tur warga), GSAP
- **Backend & Autentikasi:** Next.js Route Handlers, Auth.js v5 (Credentials + Google OAuth opsional), Zod, Server-Sent Events (SSE)
- **Database:** **Neon PostgreSQL** dengan Prisma ORM (`prisma/schema.prisma`)
- **Email & Verifikasi Opsional:** Resend (OTP email), Gemini Vision API (pra-verifikasi foto organik), Supabase Storage (opsional)

## Struktur folder proyek

```text
totoria/
├── prisma/
│   ├── schema.prisma              # Skema relasional Neon PostgreSQL (11 tabel)
│   └── seed.ts                    # Data awal 129 hub, 516 kompartemen, 12 foto organik, akun demo
├── public/
│   └── images/                    # Aset visual WebP & 12 foto dokumentasi organik
│       └── organic-docs/          # doc-01.webp sampai doc-12.webp
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/             # Halaman masuk (/login)
│   │   │   └── register/          # Halaman daftar OTP 2 langkah (/register)
│   │   ├── api/
│   │   │   ├── auth/              # Auth.js handler, register, & kirim OTP
│   │   │   ├── hubs/              # Daftar 129 hub & setor sampah QR
│   │   │   ├── iot/               # Telemetri sensor & kontrol posisi truk
│   │   │   ├── organic-proof/     # Unggah & riwayat bukti olah organik
│   │   │   ├── route-geometry/    # Proxy rute jalan aspal OSRM
│   │   │   ├── rt/                # Audit organik & resolusi sanksi RT
│   │   │   ├── stream/            # Stream SSE real-time
│   │   │   ├── uploads/           # Penyajian file unggahan lokal terautentikasi
│   │   │   └── warga/             # Avatar, data rumah tangga, profil, & izin bepergian
│   │   ├── rt/                    # Dashboard pengurus RT
│   │   ├── simulator/             # Konsol simulator IoT dark mode (RT & TRUK)
│   │   ├── truk/                  # Dashboard rute armada 4 truk
│   │   ├── warga/                 # Aplikasi mobile-first warga
│   │   ├── globals.css
│   │   ├── icon.svg
│   │   ├── layout.tsx
│   │   └── page.tsx               # Landing page publik
│   ├── components/
│   │   ├── landing/               # Bagian landing page & simulasi slot interaktif
│   │   ├── rt/                    # Komponen panel audit RT & detail hub
│   │   ├── truk/                  # Kartu armada, KPI, & daftar titik jemput
│   │   ├── ui/                    # Primitive UI (badge, button, card, input)
│   │   ├── warga/                 # Tab beranda, peta terdekat, setor, organik, profil, tur
│   │   ├── AuthSessionProvider.tsx
│   │   ├── CivicEmptyGraphic.tsx
│   │   ├── CompartmentBars.tsx
│   │   ├── DesktopHeader.tsx
│   │   ├── icons.tsx
│   │   ├── KelapaNiasMap.tsx
│   │   ├── LanguageToggle.tsx
│   │   └── RegisterMapPicker.tsx
│   ├── hooks/
│   │   └── useLandingMotion.ts    # Hook animasi GSAP untuk landing page
│   ├── lib/
│   │   ├── adapters/
│   │   │   ├── mailer.ts          # Adapter email OTP (Resend)
│   │   │   ├── storage.ts         # Adapter simpan foto (local / supabase / inline Vercel)
│   │   │   └── verifier.ts        # Adapter verifikasi organik (deterministik / Gemini Vision)
│   │   ├── auth.ts                # Konfigurasi Auth.js v5 & guard RBAC
│   │   ├── geo.ts                 # Geofence Kelapa Gading & kalkulasi jarak
│   │   ├── gsap.ts
│   │   ├── i18n.tsx               # Bahasa Indonesia / Inggris
│   │   ├── labels.ts
│   │   ├── otp.ts                 # Pembuatan & verifikasi HMAC-SHA256 OTP
│   │   ├── prisma.ts              # Singleton Prisma Client
│   │   ├── route-optimizer.ts     # Pembagian zona & optimasi rute 4 truk
│   │   ├── sse-bus.ts             # Event bus SSE dalam memori server
│   │   └── utils.ts
│   ├── types/
│   │   └── next-auth.d.ts         # Augmentasi tipe sesi Auth.js
│   └── middleware.ts              # Proteksi halaman berdasarkan peran
├── tests/
│   └── logic-and-security.test.mjs # Unit test OTP, traversal path, & header keamanan
├── .env.example                   # Contoh variabel lingkungan
├── .eslintrc.json
├── .gitattributes
├── .gitignore
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## Skema database Neon PostgreSQL (11 tabel)

| Domain | Tabel | Fungsi |
| :--- | :--- | :--- |
| Autentikasi & OTP | `User`, `VerificationCode` | Akun (`WARGA`, `RT`, `TRUK`), hash bcrypt atau Google ID, serta OTP email 6 digit (`REGISTER`, `PROFILE_UPDATE`). |
| Rumah Tangga & Profil | `Household`, `ProfileChangeLog` | Data KK, alamat, RT/RW, koordinat, sisi Kali Betik, status kepatuhan/izin bepergian, dan riwayat perubahan profil. |
| Micro-Hub & Setoran | `MicroHub`, `HubCompartment`, `DepositLog` | 129 titik Micro-Hub, 516 kompartemen independen, dan catatan setoran QR warga. |
| Organik & Kepatuhan | `OrganicProof`, `ComplianceCase` | Bukti foto organik (SHA-256, geofence, hasil AI/RT) serta kasus peringatan dan sanksi. |
| IoT & Armada | `TelemetryEvent`, `TruckRun` | Riwayat pembacaan sensor/simulator dan status rute dinamis armada truk. |

## Panduan instalasi lokal

### Prasyarat

- **Node.js 20+** dan `npm`
- Database **PostgreSQL** (direkomendasikan **Neon**)

### 1. Salin dan isi file `.env`

```bash
cp .env.example .env
```

Pada Windows PowerShell:

```powershell
copy .env.example .env
```

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `DATABASE_URL` | Ya | Connection string **pooled** Neon PostgreSQL (hostname mengandung `-pooler`, `?sslmode=require`). |
| `DIRECT_URL` | Ya | Connection string **direct/unpooled** Neon PostgreSQL untuk `prisma db push`. |
| `AUTH_SECRET` | Ya | String acak minimal 32 karakter untuk Auth.js v5. |
| `AUTH_TRUST_HOST` | Ya | Isi `"true"` untuk lokal, proxy, atau Vercel. |
| `NEXT_PUBLIC_APP_URL` | Ya | URL aplikasi (misalnya `http://localhost:3000` atau domain Vercel). |
| `STORAGE_DRIVER` | Ya | `"local"` (default lokal), `"supabase"`, atau `"inline"`. Di Vercel tanpa Supabase otomatis memakai fallback inline data URL. |
| `IOT_DEVICE_KEY` | Ya | Kunci header `x-device-key` untuk ESP32 atau simulator. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional | Mengaktifkan login Google OAuth. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_FALLBACK_EMAIL` | Opsional | Mengirim OTP email asli lewat Resend. |
| `GEMINI_API_KEY` | Opsional | Mengaktifkan pra-verifikasi foto organik memakai Gemini Vision. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Opsional | Hanya diperlukan bila `STORAGE_DRIVER="supabase"`. |

Jangan pernah meng-commit file `.env` ke GitHub. Saat deploy ke Vercel, masukkan seluruh nilai tersebut lewat menu Environment Variables di dashboard atau CLI Vercel.

### 2. Instal dependensi, sinkronkan skema, dan seed database

Untuk database Neon baru yang masih kosong:

```bash
npm run setup
```

Perintah tersebut menjalankan `npm install`, `npx prisma generate`, `npx prisma db push`, dan `npm run db:seed`. Jika database Neon sudah terisi data seed, cukup jalankan `npm install` (otomatis menjalankan `prisma generate` lewat `postinstall`).

### 3. Jalankan aplikasi dan pengujian

```bash
# Mode development
npm run dev

# Mode produksi
npm run build
npm run start

# Pengujian & lint
npm test
npm run lint
```

Buka `http://localhost:3000`.

## Akun demo hasil seed

Semua akun demo menggunakan password: **`Totoria2027!`**

| Peran | Email | Skenario |
| :--- | :--- | :--- |
| Warga (Patuh) | `warga@kelapanias.id` | Rumah tangga Budi Santoso (RT 012 / RW 017, selatan Kali Betik). |
| Warga (Review RT) | `siti@kelapanias.id` | Rumah tangga Siti Rahma (RT 005 / RW 017, memiliki kasus `REVIEW_RT`). |
| Pengurus RT | `rt@kelapanias.id` | Audit foto organik, persetujuan sanksi, dan log perubahan data warga. |
| Petugas Truk | `truk@kelapanias.id` | Rute armada 4 truk (`TRK-01` s.d. `TRK-04`) dan akses ke `/simulator`. |

### Uji cepat fitur real-time

1. Masuk sebagai **Petugas Truk** (`truk@kelapanias.id`), lalu buka `/truk` dan `/simulator` pada dua tab berdampingan.
2. Pilih salah satu truk (`TRK-01` sampai `TRK-04`) untuk mengatur kecepatannya, atau geser slider kapasitas salah satu hub hingga `>= 80%` lalu kirim sensor.
3. Peta, daftar jemput, dan indikator kapasitas di `/truk`, `/rt`, dan `/warga` langsung berubah lewat SSE.

## Catatan alat bantu pengembangan

Dalam proses pembuatan Totoria, saya memanfaatkan **Antigravity (agy)** serta ekosistem Google, yaitu **Google Flow** untuk pembuatan aset visual pendukung dan **Gemini** untuk brainstorming ide serta draf komponen awal. Seluruh integrasi database Neon PostgreSQL, alur RBAC dan keamanan OTP, logika optimasi rute, pengujian, serta penyempurnaan fitur dilanjutkan dan diuji secara mandiri.

## Catatan validasi dan keamanan

- Pada penerapan nyata bersama kelurahan, validasi nomor KTP/KK dapat dihubungkan ke basis data RT/RW atau Dukcapil.
- File `.env`, database SQLite percobaan lokal, dan folder unggahan runtime tidak dimasukkan ke dalam repository publik.

we love bunnies
