'use client';

import { useI18n } from '@/lib/i18n/useI18n';
import { SUPPORTED_LANGUAGES, type Language } from '@/lib/i18n/types';

const labels: Record<Language, string> = { es: 'ES', en: 'EN', pt: 'PT' };

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();

  return (
    <div className="fixed right-3 top-3 z-50 flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/90 p-1 shadow-xl backdrop-blur" role="group" aria-label={t('language.label')}>
      {SUPPORTED_LANGUAGES.map((option) => (
        <button key={option} type="button" onClick={() => setLanguage(option)} aria-pressed={language === option} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${language === option ? 'bg-cyan-300 text-slate-950' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
          {labels[option]}
        </button>
      ))}
    </div>
  );
}
