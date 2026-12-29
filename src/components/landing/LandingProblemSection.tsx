'use client';

import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const PROBLEMS = [
  {
    index: '01',
    titleId: 'Kepatuhan organik',
    titleEn: 'Organic compliance',
    metricId: '4 kategori',
    metricEn: '4 categories',
    bodyId: (
      <>
        Warga wajib memilah <span className="font-mono tabular-nums">4</span> kategori dan
        mengolah organik dari sumber sesuai Ingub DKI No.{' '}
        <span className="font-mono tabular-nums">5/2026</span>. Totoria mencatat bukti foto
        kamera aplikasi dengan persetujuan manual pengurus RT (
        <span className="font-mono text-[13px] tabular-nums">
          Patuh → SP1 → Review RT → Denda Rp100rb/200rb
        </span>
        ), tanpa denda otomatis buta.
      </>
    ),
    bodyEn: (
      <>
        Residents must sort <span className="font-mono tabular-nums">4</span> categories and
        process organics at source under Ingub DKI No.{' '}
        <span className="font-mono tabular-nums">5/2026</span>. Totoria logs in-app camera
        proof with manual RT officer approval (
        <span className="font-mono text-[13px] tabular-nums">
          Compliant → SP1 → RT Review → Rp100k/200k Fine
        </span>
        ), with no blind auto-fines.
      </>
    ),
  },
  {
    index: '02',
    titleId: 'Jarak & sekat Kali Betik',
    titleEn: 'Distance & Kali Betik',
    metricId: '≤ 1,8 mnt',
    metricEn: '≤ 1.8 min',
    bodyId: (
      <>
        Rumah jauh dari gerbang utama atau terpisah saluran Kali Betik membuat warga enggan
        berjalan kaki. <span className="font-mono tabular-nums">12</span> Micro-Hub pilot
        ditempatkan di sisi utara (Nias X-XIII) dan selatan (Nias I-IX) agar{' '}
        <span className="font-mono tabular-nums">90%</span> rumah berjarak{' '}
        <span className="font-mono tabular-nums">≤ 1,8 mnt</span> jalan kaki tanpa menyeberangi
        kanal.
      </>
    ),
    bodyEn: (
      <>
        Homes far from the main gate or split by the Kali Betik canal discourage walking drops.{' '}
        <span className="font-mono tabular-nums">12</span> pilot Micro-Hubs sit on the north
        (Nias X-XIII) and south (Nias I-IX) banks so{' '}
        <span className="font-mono tabular-nums">90%</span> of homes are within a{' '}
        <span className="font-mono tabular-nums">≤ 1.8 min</span> walk without crossing the
        canal.
      </>
    ),
  },
  {
    index: '03',
    titleId: 'Rute truk boros solar',
    titleEn: 'Static truck routes',
    metricId: '≥ 80% / 48 jam',
    metricEn: '≥ 80% / 48h',
    bodyId: (
      <>
        Pengangkutan harian mengunjungi titik kosong. Pemicu sensor{' '}
        <span className="font-mono tabular-nums">≥ 80%</span> atau organik{' '}
        <span className="font-mono tabular-nums">≥ 48 jam</span> memotong perjalanan kosong
        pada basis <span className="font-mono tabular-nums">0,3 L/km</span> solar dan{' '}
        <span className="font-mono tabular-nums">0,78 kg CO₂e/km</span>.
      </>
    ),
    bodyEn: (
      <>
        Daily runs still visit empty bins. Sensor cues at{' '}
        <span className="font-mono tabular-nums">≥ 80%</span> fill or organics{' '}
        <span className="font-mono tabular-nums">≥ 48h</span> cut empty trips using a baseline
        of <span className="font-mono tabular-nums">0.3 L/km</span> diesel and{' '}
        <span className="font-mono tabular-nums">0.78 kg CO₂e/km</span>.
      </>
    ),
  },
] as const;

export function LandingProblemSection() {
  const { t, lang } = useLanguage();

  return (
    <section
      id="masalah"
      data-reveal-section="masalah"
      className="scroll-mt-20 bg-surface py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-2xl" data-reveal-item>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ingub-organik tabular-nums">
            INGUB DKI NO. 5/2026
          </p>
          <h2 className="mt-2.5 text-balance font-heading text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-4xl">
            {t(
              'Tiga masalah utama di komplek.',
              'Three core bottlenecks in the neighborhood.',
            )}
          </h2>
          <p className="mt-3 max-w-[54ch] text-pretty text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
            {t(
              'Ringkasan kendala lapangan di RW 017 Kelapa Nias yang menjadi dasar penempatan Micro-Hub, verifikasi organik, dan penjadwalan armada.',
              'A summary of field constraints in RW 017 Kelapa Nias behind Micro-Hub placement, organic verification, and fleet dispatch.',
            )}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:mt-12 lg:grid-cols-3 lg:gap-0">
          {PROBLEMS.map((item, idx) => (
            <article
              key={item.index}
              data-reveal-item
              className={cn(
                'flex flex-col border-t border-border pt-5 lg:border-t-0 lg:pt-0',
                idx > 0 && 'lg:border-l lg:border-border lg:pl-8',
                idx < PROBLEMS.length - 1 && 'lg:pr-8',
              )}
            >
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-xs font-semibold tracking-wider text-ink-muted tabular-nums">
                  {item.index}
                </span>
                <span className="font-mono text-xs font-medium text-ingub-organik tabular-nums">
                  {lang === 'id' ? item.metricId : item.metricEn}
                </span>
              </div>

              <h3 className="mt-3 font-heading text-lg font-semibold tracking-[-0.015em] text-ink-primary">
                {lang === 'id' ? item.titleId : item.titleEn}
              </h3>

              <p className="mt-2.5 text-pretty text-sm leading-relaxed text-ink-secondary">
                {lang === 'id' ? item.bodyId : item.bodyEn}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
