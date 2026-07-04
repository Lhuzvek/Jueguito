import { CARD_DEFINITIONS } from '@/data/cards';
import type { RoundResolution } from '@/lib/game/types';
import { GameCard } from './GameCard';
import { useI18n } from '@/lib/i18n/useI18n';

interface ResultScreenProps {
  winnerName: string;
  roundsPlayed: number;
  finalRound: RoundResolution | null;
  onRevancha: () => void;
  onRestart: () => void;
}

export function ResultScreen({ winnerName, roundsPlayed, finalRound, onRevancha, onRestart }: ResultScreenProps) {
  const { t } = useI18n();
  const finalCardA = finalRound ? CARD_DEFINITIONS[finalRound.playerAcardId] : null;
  const finalCardB = finalRound ? CARD_DEFINITIONS[finalRound.playerBcardId] : null;

  return (
    <section className="mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-amber-300/20 bg-slate-950/80 shadow-2xl shadow-black/40">
      <div className="relative overflow-hidden px-6 py-12 text-center sm:px-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.18),transparent_55%)]" />
        <div className="relative">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-3xl">✦</div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.35em] text-amber-200">{t('result.finished')}</p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">{t('result.victory', { name: winnerName })}</h2>
          <p className="mx-auto mt-4 max-w-xl text-slate-300">{roundsPlayed === 1 ? t('result.afterOneRound') : t('result.afterRounds', { count: roundsPlayed })}</p>
        </div>
      </div>

      {finalRound && (
        <div className="mx-6 rounded-2xl border border-white/10 bg-slate-900/80 p-5 sm:mx-10">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{t('result.decidingRound')}</div>
          <div className="mt-4 overflow-x-auto pb-2">
            <div className="mx-auto flex min-w-[23rem] items-center justify-center gap-4">
              {finalCardA && <GameCard card={finalCardA} />}
              <div className="rounded-full border border-white/10 bg-slate-950 px-3 py-2 text-xs font-black text-slate-500">{t('common.vs')}</div>
              {finalCardB && <GameCard card={finalCardB} />}
            </div>
          </div>
          <div className="mt-3 text-center text-xs text-slate-500">{t('result.finalValue', { a: finalRound.playerAValueCombate, b: finalRound.playerBValueCombate })}</div>
        </div>
      )}

      <div className="flex flex-col gap-3 p-6 sm:flex-row sm:justify-center sm:p-10">
        <button className="rounded-xl bg-cyan-300 px-6 py-3.5 font-bold text-slate-950 transition hover:bg-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:ring-offset-2 focus:ring-offset-slate-950" onClick={onRevancha} type="button">
          {t('result.rematch')}
        </button>
        <button className="rounded-xl border border-slate-700 px-6 py-3.5 font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-900" onClick={onRestart} type="button">
          {t('result.home')}
        </button>
      </div>
    </section>
  );
}
