import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { ALL_KELAPA_GADING_HUBS } from '../src/lib/geo';

const prisma = new PrismaClient();

const CATEGORIES = ['ORGANIK', 'ANORGANIK', 'B3', 'RESIDU'] as const;

async function main() {
  const demoPassHash = await bcrypt.hash('Totoria2027!', 10);

  // 1. Seed 3 akun demo RBAC (Warga, Pengurus RT, Petugas Truk)
  const warga = await prisma.user.upsert({
    where: { email: 'warga@kelapanias.id' },
    update: {},
    create: {
      name: 'Budi Santoso',
      email: 'warga@kelapanias.id',
      passwordHash: demoPassHash,
      role: 'WARGA',
      household: {
        create: {
          kkNumber: '3172060101900001',
          address: 'Jl. Kelapa Nias V Blok PC 12 No. 8',
          rt: '012',
          rw: '017',
          lat: -6.15261,
          lng: 106.91085,
          canalSide: 'selatan',
          complianceState: 'PATUH'
        }
      }
    }
  });

  const wargaPelanggar = await prisma.user.upsert({
    where: { email: 'siti@kelapanias.id' },
    update: {},
    create: {
      name: 'Siti Rahma',
      email: 'siti@kelapanias.id',
      passwordHash: demoPassHash,
      role: 'WARGA',
      household: {
        create: {
          kkNumber: '3172060101900002',
          address: 'Jl. Kelapa Nias XI Blok PB 4 No. 15',
          rt: '005',
          rw: '017',
          lat: -6.14972,
          lng: 106.91102,
          canalSide: 'utara',
          complianceState: 'REVIEW_RT',
          cases: {
            create: {
              stage: 'REVIEW_RT',
              fineAmount: 100000,
              reason: '14 hari tanpa bukti olah organik rumah tangga maupun setor slot Hijau (setelah SP1).'
            }
          }
        }
      }
    }
  });

  await prisma.user.upsert({
    where: { email: 'rt@kelapanias.id' },
    update: {},
    create: {
      name: 'Hendra Wijaya (Ketua RT 012)',
      email: 'rt@kelapanias.id',
      passwordHash: demoPassHash,
      role: 'RT'
    }
  });

  const driver = await prisma.user.upsert({
    where: { email: 'truk@kelapanias.id' },
    update: {},
    create: {
      name: 'Agus Supriyadi (Petugas DLH)',
      email: 'truk@kelapanias.id',
      passwordHash: demoPassHash,
      role: 'TRUK'
    }
  });

  const rina = await prisma.user.upsert({
    where: { email: 'rina@kelapagading.id' },
    update: {},
    create: {
      name: 'Rina Kusuma',
      email: 'rina@kelapagading.id',
      passwordHash: demoPassHash,
      role: 'WARGA',
      household: {
        create: {
          kkNumber: '3172060101900003',
          address: 'Jl. Kelapa Hibrida Raya Blok RB 2 No. 11',
          rt: '008',
          rw: '014',
          lat: -6.14492,
          lng: 106.90391,
          canalSide: 'utara',
          complianceState: 'PATUH',
        },
      },
    },
  });

  const darmawan = await prisma.user.upsert({
    where: { email: 'darmawan@kelapagading.id' },
    update: {},
    create: {
      name: 'Darmawan Putra',
      email: 'darmawan@kelapagading.id',
      passwordHash: demoPassHash,
      role: 'WARGA',
      household: {
        create: {
          kkNumber: '3172060101900004',
          address: 'Jl. Kelapa Puan Raya Blok PF 7 No. 3',
          rt: '003',
          rw: '011',
          lat: -6.16188,
          lng: 106.90602,
          canalSide: 'selatan',
          complianceState: 'PATUH',
        },
      },
    },
  });

  // 2. Bersihkan ID lama H13..H24 (jika ada) lalu seed 129 Micro-Hub di 13 komplek tapak Kelapa Gading + 516 kompartemen
  await prisma.microHub.deleteMany({
    where: {
      id: {
        in: ['H13', 'H14', 'H15', 'H16', 'H17', 'H18', 'H19', 'H20', 'H21', 'H22', 'H23', 'H24'],
      },
    },
  });

  await prisma.microHub.createMany({
    data: ALL_KELAPA_GADING_HUBS.map((h) => ({
      id: h.id,
      name: h.name,
      complexName: h.complexName,
      canalSide: h.canalSide,
      lat: h.lat,
      lng: h.lng,
    })),
    skipDuplicates: true,
  });

  const compartmentRows = ALL_KELAPA_GADING_HUBS.flatMap((h) =>
    CATEGORIES.map((cat, i) => {
      const fillPercent = h.defaultFill[i];
      return {
        hubId: h.id,
        category: cat,
        fillPercent,
        weightGram: Math.round(fillPercent * 180),
        organicAgeHours: cat === 'ORGANIK' ? h.defaultAge : 0,
      };
    }),
  );
  // Refresh seluruh kompartemen di semua 13 komplek agar skenario demo 4 truk selalu aktif
  await prisma.hubCompartment.deleteMany({});
  await prisma.hubCompartment.createMany({
    data: compartmentRows,
  });

  // 3. Seed 12 dokumentasi pengolahan organik rumah tangga (Komposter, Biopori, Maggot/Biokonversi)
  const organicDocs: Array<{
    hash: string;
    userId: string;
    imageUrl: string;
    method: 'KOMPOSTER' | 'BIOPORI' | 'MAGGOT';
    lat: number;
    lng: number;
    rtStatus: 'APPROVED' | 'PENDING_RT';
    rtNote: string | null;
    daysAgo: number;
  }> = [
    { hash: 'seed-organic-doc-01', userId: warga.id,         imageUrl: '/images/organic-docs/doc-01.webp', method: 'KOMPOSTER', lat: -6.15261, lng: 106.91085, rtStatus: 'APPROVED',   rtNote: 'Tong komposter rumah tertutup rapi di halaman samping.', daysAgo: 12 },
    { hash: 'seed-organic-doc-02', userId: warga.id,         imageUrl: '/images/organic-docs/doc-02.webp', method: 'KOMPOSTER', lat: -6.15264, lng: 106.91089, rtStatus: 'APPROVED',   rtNote: 'Sisa dapur dan cangkang telur terpilah baik.',          daysAgo: 8  },
    { hash: 'seed-organic-doc-03', userId: warga.id,         imageUrl: '/images/organic-docs/doc-03.webp', method: 'KOMPOSTER', lat: -6.15259, lng: 106.91082, rtStatus: 'APPROVED',   rtNote: 'Komposisi bahan hijau dan organik dapur sudah sesuai.', daysAgo: 4  },
    { hash: 'seed-organic-doc-04', userId: warga.id,         imageUrl: '/images/organic-docs/doc-04.webp', method: 'KOMPOSTER', lat: -6.15262, lng: 106.91084, rtStatus: 'PENDING_RT', rtNote: null,                                                    daysAgo: 1  },
    { hash: 'seed-organic-doc-05', userId: rina.id,          imageUrl: '/images/organic-docs/doc-05.webp', method: 'KOMPOSTER', lat: -6.14492, lng: 106.90391, rtStatus: 'APPROVED',   rtNote: 'Kompos matang siap digunakan untuk tanaman rumah.',     daysAgo: 10 },
    { hash: 'seed-organic-doc-06', userId: darmawan.id,      imageUrl: '/images/organic-docs/doc-06.webp', method: 'KOMPOSTER', lat: -6.16188, lng: 106.90602, rtStatus: 'APPROVED',   rtNote: 'Lapisan daun kering dan sisa organik tertata rapi.',    daysAgo: 6  },
    { hash: 'seed-organic-doc-07', userId: rina.id,          imageUrl: '/images/organic-docs/doc-07.webp', method: 'BIOPORI',   lat: -6.14495, lng: 106.90388, rtStatus: 'APPROVED',   rtNote: 'Pipa biopori 4 inci siap dipasang di taman depan.',     daysAgo: 9  },
    { hash: 'seed-organic-doc-08', userId: wargaPelanggar.id,imageUrl: '/images/organic-docs/doc-08.webp', method: 'KOMPOSTER', lat: -6.14972, lng: 106.91102, rtStatus: 'PENDING_RT', rtNote: null,                                                    daysAgo: 1  },
    { hash: 'seed-organic-doc-09', userId: darmawan.id,      imageUrl: '/images/organic-docs/doc-09.webp', method: 'BIOPORI',   lat: -6.16191, lng: 106.90605, rtStatus: 'PENDING_RT', rtNote: null,                                                    daysAgo: 2  },
    { hash: 'seed-organic-doc-10', userId: rina.id,          imageUrl: '/images/organic-docs/doc-10.webp', method: 'MAGGOT',    lat: -6.14490, lng: 106.90394, rtStatus: 'APPROVED',   rtNote: 'Media biokonversi rumah aktif dan tidak berbau.',       daysAgo: 7  },
    { hash: 'seed-organic-doc-11', userId: darmawan.id,      imageUrl: '/images/organic-docs/doc-11.webp', method: 'MAGGOT',    lat: -6.16185, lng: 106.90599, rtStatus: 'APPROVED',   rtNote: 'Kotak biokonversi bersih dengan alas kertas lembap.',   daysAgo: 5  },
    { hash: 'seed-organic-doc-12', userId: wargaPelanggar.id,imageUrl: '/images/organic-docs/doc-12.webp', method: 'BIOPORI',   lat: -6.14970, lng: 106.91105, rtStatus: 'PENDING_RT', rtNote: null,                                                    daysAgo: 0  },
  ];

  for (const doc of organicDocs) {
    const createdAt = new Date(Date.now() - doc.daysAgo * 24 * 60 * 60 * 1000);
    await prisma.organicProof.upsert({
      where: { sha256Hash: doc.hash },
      update: {
        imageUrl: doc.imageUrl,
        method: doc.method,
        rtStatus: doc.rtStatus,
        rtNote: doc.rtNote,
      },
      create: {
        userId: doc.userId,
        imageUrl: doc.imageUrl,
        sha256Hash: doc.hash,
        method: doc.method,
        lat: doc.lat,
        lng: doc.lng,
        insideFence: true,
        aiLabel: doc.rtStatus === 'APPROVED' ? 'ORGANIK_VALID' : null,
        aiConfidence: doc.rtStatus === 'APPROVED' ? 0.92 : null,
        rtStatus: doc.rtStatus,
        rtNote: doc.rtNote,
        reviewedBy: doc.rtStatus === 'APPROVED' ? 'Hendra Wijaya (Ketua RT 012)' : null,
        reviewedAt: doc.rtStatus === 'APPROVED' ? createdAt : null,
        createdAt,
      },
    });
  }

  // 4. Seed 3 setoran terbaru warga demo (idempoten) agar Recent Drop-off selalu terisi
  const existingDeposits = await prisma.depositLog.count({ where: { userId: warga.id } });
  if (existingDeposits === 0) {
    await prisma.depositLog.createMany({
      data: [
        { userId: warga.id, hubId: 'H8', category: 'ORGANIK',   weightGram: 500, createdAt: new Date(Date.now() - 2 * 3600 * 1000) },
        { userId: warga.id, hubId: 'H8', category: 'ANORGANIK', weightGram: 400, createdAt: new Date(Date.now() - 26 * 3600 * 1000) },
        { userId: warga.id, hubId: 'H5', category: 'RESIDU',    weightGram: 250, createdAt: new Date(Date.now() - 52 * 3600 * 1000) },
      ],
    });
  }

  // 5. Seed 1 TruckRun awal di gerbang selatan Jl. Kelapa Nias
  const existingRun = await prisma.truckRun.findFirst({ where: { driverId: driver.id } });
  if (!existingRun) {
    await prisma.truckRun.create({
      data: {
        driverId: driver.id,
        status: 'IDLE',
        currentLat: -6.154653,
        currentLng: 106.911133,
        speedKmh: 25
      }
    });
  }

  console.log('Seed Totoria selesai:', {
    warga: warga.email,
    reviewCase: wargaPelanggar.email,
    hubs: ALL_KELAPA_GADING_HUBS.length,
    compartments: ALL_KELAPA_GADING_HUBS.length * 4,
    organicProofs: organicDocs.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
