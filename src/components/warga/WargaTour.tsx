'use client';

import { useEffect } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import type { Lang } from '@/lib/i18n';

const TOUR_STORAGE_KEY = 'totoria_warga_tour_done';

export function startWargaTour(lang: Lang) {
  const isEn = lang === 'en';
  const instance = driver({
    showProgress: true,
    allowClose: true,
    animate: true,
    overlayOpacity: 0.45,
    nextBtnText: isEn ? 'Next' : 'Lanjut',
    prevBtnText: isEn ? 'Back' : 'Kembali',
    doneBtnText: isEn ? 'Finish' : 'Selesai',
    progressText: '{{current}} / {{total}}',
    popoverClass: 'totoria-driver-popover',
    steps: [
      {
        element: '#tour-compliance',
        popover: {
          title: isEn ? 'Your Household Status' : 'Status Rumah Anda',
          description: isEn
            ? 'See whether your home is actively sorting organics or has a travel pause.'
            : 'Pantau apakah rumah Anda sudah aktif memilah atau sedang izin bepergian.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '#tour-nearest-hub',
        popover: {
          title: isEn ? 'Nearest 4-Slot Micro-Hub' : 'Micro-Hub Terdekat',
          description: isEn
            ? 'Check fill levels for Organic, Inorganic, B3, and Residual slots before walking out.'
            : 'Cek isi slot Organik, Anorganik, B3, dan Residu sebelum jalan kaki ke Hub.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '#tour-quick-actions',
        popover: {
          title: isEn ? 'Quick Actions' : 'Aksi Cepat',
          description: isEn
            ? 'Tap here to log a Hub drop-off or send a live compost photo from your camera.'
            : 'Tekan di sini untuk mencatat setoran ke Hub atau mengirim foto kompos dari kamera.',
          side: 'top',
          align: 'center',
        },
      },
      {
        element: '#tour-nav',
        popover: {
          title: isEn ? 'Profile, Photo & RT/RW' : 'Profil, Foto & RT/RW',
          description: isEn
            ? 'Switch tabs anytime. Open Profile to change your photo, RT/RW, language, or travel pause.'
            : 'Pindah menu kapan saja. Buka Profil untuk ganti foto, RT/RW, bahasa, atau izin bepergian.',
          side: 'right',
          align: 'start',
        },
      },
    ],
    onDestroyed: () => {
      try {
        localStorage.setItem(TOUR_STORAGE_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    },
  });

  instance.drive();
}

export function WargaTourAutoStart({ ready, lang }: { ready: boolean; lang: Lang }) {
  useEffect(() => {
    if (!ready) return;
    let done = false;
    try {
      done = localStorage.getItem(TOUR_STORAGE_KEY) === '1';
    } catch {
      done = true;
    }
    if (done) return;

    const timer = setTimeout(() => {
      if (document.querySelector('#tour-compliance')) {
        startWargaTour(lang);
      }
    }, 550);

    return () => clearTimeout(timer);
  }, [ready, lang]);

  return null;
}
