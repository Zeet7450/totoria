'use client';

import { useLanguage, type Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface LanguageToggleProps {
  dark?: boolean;
  className?: string;
}

const OPTIONS: ReadonlyArray<{ code: Lang; label: string }> = [
  { code: 'id', label: 'ID' },
  { code: 'en', label: 'EN' },
];

export function LanguageToggle({ dark = false, className }: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Bahasa / Language"
      className={cn(
        'inline-flex items-center gap-0.5 p-1',
        dark
          ? 'rounded-control border border-slate-700 bg-slate-800/80'
          : 'rounded-control bg-subtle',
        className,
      )}
    >
      {OPTIONS.map(({ code, label }) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => setLang(code)}
            className={cn(
              'min-h-[44px] min-w-[44px] rounded-tag font-mono text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik sm:h-8 sm:min-h-0 sm:min-w-0 sm:px-2.5',
              dark
                ? active
                  ? 'bg-slate-950 text-[#FEF08A]'
                  : 'text-slate-300 hover:text-white'
                : active
                  ? 'bg-surface text-ink-primary shadow-card'
                  : 'text-ink-secondary hover:text-ink-primary',
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
