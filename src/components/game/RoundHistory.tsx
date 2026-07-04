import { CARD_DEFINITIONS } from '@/data/cards';
import type { RoundResolution } from '@/lib/game/types';
import { useI18n } from '@/lib/i18n/useI18n';
import type { TranslationKey } from '@/lib/i18n/dictionaries';

interface RoundHistoryProps {
  history: RoundResolution[];
  playerAName: string;
  playerBName: string;
}

export function RoundHistory({ history, playerAName, playerBName }: RoundHistoryProps) {
  const { t } = useI18n();

  function resultLabel(round: RoundResolution) {
    return round.result === 'tie' ? t('history.tie') : t('history.won', { name: round.result === 'playerA' ? playerAName : playerBName });
  }

  return (
    <aside className="2xl:sticky 2xl:top-4 2xl:self-start">
      <details open className="group rounded-2xl border border-white/10 bg-slate-950/65 shadow-2xl shadow-black/20">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 marker:hidden">
          <div><span className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">{t('history.log')}</span><h3 className="text-base font-bold text-white">{t('history.title')}</h3></div>
          <div className="flex items-center gap-2"><span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] text-slate-400">{t('history.rounds', { count: history.length })}</span><span className="text-xs text-slate-500 transition group-open:rotate-180">⌄</span></div>
        </summary>

        <div className="max-h-[26rem] space-y-2 overflow-y-auto border-t border-white/[0.06] p-3 2xl:max-h-[calc(100vh-7rem)]">
        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center">
            <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-lg text-slate-500">0</div>
            <p className="mt-3 text-sm text-slate-400">{t('history.empty')}</p>
            <p className="mt-1 text-xs text-slate-600">{t('history.hint')}</p>
          </div>
        ) : (
          [...history].reverse().map((round, index) => {
            const cardA = CARD_DEFINITIONS[round.playerAcardId];
            const cardB = CARD_DEFINITIONS[round.playerBcardId];
            const isLatest = index === 0;

            return (
              <article key={`${round.roundNumber}-${round.playerAcardId}-${round.playerBcardId}`} className={`rounded-xl border p-3 ${isLatest ? 'border-cyan-400/30 bg-cyan-400/[0.06]' : 'border-slate-800 bg-slate-900/70'}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{t('history.round', { number: round.roundNumber })}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${round.result === 'tie' ? 'bg-amber-400/10 text-amber-200' : 'bg-emerald-400/10 text-emerald-200'}`}>
                    {resultLabel(round)}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
                  <div>
                    <div className="truncate font-semibold text-white">{cardA?.name ?? round.playerAcardId}</div>
                    <div className="mt-1 text-xs text-slate-500">{round.playerAPower} {round.playerABonus >= 0 ? '+' : '−'} {Math.abs(round.playerABonus)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950 px-2 py-1 font-bold text-slate-400">{round.playerAValueCombate} : {round.playerBValueCombate}</div>
                  <div className="text-right">
                    <div className="truncate font-semibold text-white">{cardB?.name ?? round.playerBcardId}</div>
                    <div className="mt-1 text-xs text-slate-500">{round.playerBPower} {round.playerBBonus >= 0 ? '+' : '−'} {Math.abs(round.playerBBonus)}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/5 pt-3 text-[11px] text-slate-400">
                  <span className="rounded-md bg-slate-950/80 px-2 py-1">{t('history.effect', { effect: t(`card.effect.${round.effectApplied}` as TranslationKey) })}</span>
                  <span className="rounded-md bg-slate-950/80 px-2 py-1">{t('history.damageTo', { name: playerAName, damage: round.damageToPlayerA })}</span>
                  <span className="rounded-md bg-slate-950/80 px-2 py-1">{t('history.damageTo', { name: playerBName, damage: round.damageToPlayerB })}</span>
                </div>
              </article>
            );
          })
        )}
        </div>
      </details>
    </aside>
  );
}
