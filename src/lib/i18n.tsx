'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Lang = 'id' | 'en';

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (idText: string, enText: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'id',
  setLang: () => {},
  t: (idText) => idText,
});

const STORAGE_KEY = 'totoria-lang';

function readStoredLang(): Lang | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'id' || stored === 'en') {
      return stored;
    }
  } catch {
    // Ignore storage access errors (private mode, disabled storage, etc.)
  }
  return null;
}

/**
 * Mendeteksi bahasa tampilan secara otomatis dari pengaturan browser pengguna.
 * Bahasa Indonesia (`id`) atau Melayu (`ms`) dipetakan ke `'id'`, selain itu `'en'`.
 */
function detectBrowserLang(): Lang {
  if (typeof navigator === 'undefined') return 'id';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'id'];
  const primary = (candidates[0] ?? 'id').toLowerCase();
  if (primary.startsWith('id') || primary.startsWith('ms')) {
    return 'id';
  }
  return 'en';
}

/**
 * Provider bahasa: memprioritaskan preferensi yang disimpan di localStorage (`totoria-lang`),
 * lalu jatuh kembali ke bahasa browser pengguna serta mendengarkan event `languagechange`
 * selama pengguna belum menetapkan pilihan manual.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('id');

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  }, []);

  useEffect(() => {
    const applyInitial = () => {
      const stored = readStoredLang();
      const resolved = stored ?? detectBrowserLang();
      setLangState(resolved);
      document.documentElement.lang = resolved;
    };

    const handleLanguageChange = () => {
      if (readStoredLang() !== null) return;
      const detected = detectBrowserLang();
      setLangState(detected);
      document.documentElement.lang = detected;
    };

    applyInitial();
    window.addEventListener('languagechange', handleLanguageChange);
    return () => window.removeEventListener('languagechange', handleLanguageChange);
  }, []);

  const t = useCallback(
    (idText: string, enText: string) => (lang === 'en' ? enText : idText),
    [lang],
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
