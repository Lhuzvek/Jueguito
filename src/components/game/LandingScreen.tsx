import { useI18n } from '@/lib/i18n/useI18n';

export function LandingScreen() {
  const { t } = useI18n();

  return (
    <section className="rounded-3xl border border-slate-700 bg-slate-900/70 p-8 shadow-2xl shadow-black/30">
      <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">{t('landing.eyebrow')}</p>
      <h1 className="mt-4 text-4xl font-semibold text-white">Veyra Clash</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-300">{t('landing.description')}</p>
      <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-300">
        <span className="rounded-full border border-slate-700 px-3 py-1">{t('landing.local')}</span>
        <span className="rounded-full border border-slate-700 px-3 py-1">{t('landing.noLogin')}</span>
        <span className="rounded-full border border-slate-700 px-3 py-1">{t('landing.noRealtime')}</span>
      </div>
    </section>
  );
}
