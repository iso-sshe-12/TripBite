import React, { createContext, useContext, useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

export type Language = 'th' | 'en';

const STORAGE_KEY = 'tripbite_v1_language';

interface LanguageContextValue {
  lang: Language;
  isEN: boolean;
  isTH: boolean;
  setLang: (next: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'th',
  isEN: false,
  isTH: true,
  setLang: () => {},
  toggleLang: () => {},
});

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'th') return saved;
  } catch {
    // ignore storage errors
  }
  return 'th';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'th' ? 'en' : 'th'));

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isEN: lang === 'en',
        isTH: lang === 'th',
        setLang,
        toggleLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

interface LanguageToggleProps {
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ compact = false }) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === 'en' ? 'Select language' : 'เลือกภาษา'}
      className={`inline-flex items-center rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-0.5 shrink-0 ${
        compact ? 'h-[36px]' : 'h-[40px]'
      }`}
    >
      {!compact && (
        <Globe className="w-3.5 h-3.5 text-[#64748B] ml-2 mr-1 hidden sm:block shrink-0" aria-hidden="true" />
      )}
      <button
        type="button"
        onClick={() => setLang('th')}
        aria-pressed={lang === 'th'}
        className={`h-full px-2.5 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap ${
          lang === 'th'
            ? 'bg-white text-[#0F172A] shadow-xs'
            : 'text-[#64748B] hover:text-[#0F172A]'
        }`}
      >
        ไทย
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`h-full px-2.5 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap ${
          lang === 'en'
            ? 'bg-white text-[#0F172A] shadow-xs'
            : 'text-[#64748B] hover:text-[#0F172A]'
        }`}
      >
        EN
      </button>
    </div>
  );
};
