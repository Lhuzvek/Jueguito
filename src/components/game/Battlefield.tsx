import { CardBack, GameCard } from './GameCard';
import { CARD_DEFINITIONS } from '@/data/cards';
import type { RoundResolution } from '@/lib/game/types';
import { useI18n } from '@/lib/i18n/useI18n';
import type { TranslationKey } from '@/lib/i18n/dictionaries';

interface BattlefieldProps {
  playerAName: string;
  playerBName: string;
  playerAReady: boolean;
  playerBReady: boolean;
  resolution: RoundResolution | null;
  phase: 'choosing' | 'resolved';
}

function EmptySlot({ label }: { label: string }) {
  return (
    <div className="grid h-[12.5rem] w-[8.5rem] place-items-center rounded-[1rem] border-2 border-dashed border-white/10 bg-black/10 sm:h-[13.5rem] sm:w-[9rem]">
      <div className="text-center"><div className="mx-auto h-2 w-2 rounded-full bg-slate-700" /><div className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">{label}</div></div>
    </div>
  );
}

export function Battlefield({ playerAName, playerBName, playerAReady, playerBReady, resolution, phase }: BattlefieldProps) {
  const { t } = useI18n();
  const cardA = resolution ? CARD_DEFINITIONS[resolution.playerAcardId] : null;
  const cardB = resolution ? CARD_DEFINITIONS[resolution.playerBcardId] : null;
  const resultLabel = resolution?.result === 'tie' ? t('battlefield.tie') : resolution ? t('battlefield.roundFor', { name: resolution.result === 'playerA' ? playerAName : playerBName }) : t('battlefield.preparation');

  return (
    <section className="battlefield-surface relative overflow-hidden rounded-[1.5rem] border border-white/10 px-3 py-4 sm:px-6">
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-cyan-200/20 to-transparent" />
      <div className="relative text-center">
        <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-200/70">{t('battlefield.zone')}</div>
        <h2 className="mt-1 text-base font-black text-white">{resultLabel}</h2>
      </div>

      <div className="relative mt-3 overflow-x-auto pb-1">
        <div className="mx-auto flex min-w-[22rem] items-center justify-center gap-2 sm:gap-5">
        <div className="text-center">
          <div className="mb-2 truncate text-xs font-semibold text-slate-400">{playerAName}</div>
          {phase === 'resolved' && cardA ? <div className="card-reveal"><GameCard card={cardA} size="battlefield" /></div> : playerAReady ? <CardBack /> : <EmptySlot label={t('battlefield.waiting')} />}
        </div>
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-slate-950 text-[10px] font-black text-slate-500 shadow-xl">VS</div>
        <div className="text-center">
          <div className="mb-2 truncate text-xs font-semibold text-slate-400">{playerBName}</div>
          {phase === 'resolved' && cardB ? <div className="card-reveal"><GameCard card={cardB} size="battlefield" /></div> : playerBReady ? <CardBack /> : <EmptySlot label={t('battlefield.waiting')} />}
        </div>
        </div>
      </div>

      {phase === 'resolved' && resolution && (
        <div className="round-feedback relative mx-auto mt-3 max-w-3xl rounded-xl border border-white/10 bg-slate-950/80 p-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
            <div className="grid grid-cols-4 gap-2 text-center">
              <Stat label={t('battlefield.base')} value={resolution.playerAPower} />
              <Stat label={t('battlefield.bonus')} value={resolution.playerABonus} signed />
              <Stat label={t('battlefield.value')} value={resolution.playerAValueCombate} strong />
              <Stat label={t('battlefield.damage')} value={resolution.damageToPlayerA} danger />
            </div>
            <div className="max-w-36 text-center text-[9px] font-semibold leading-tight text-slate-500">{t(`card.effect.${resolution.effectApplied}` as TranslationKey)}</div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <Stat label={t('battlefield.base')} value={resolution.playerBPower} />
              <Stat label={t('battlefield.bonus')} value={resolution.playerBBonus} signed />
              <Stat label={t('battlefield.value')} value={resolution.playerBValueCombate} strong />
              <Stat label={t('battlefield.damage')} value={resolution.damageToPlayerB} danger />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, signed = false, strong = false, danger = false }: { label: string; value: number; signed?: boolean; strong?: boolean; danger?: boolean }) {
  return <div className="rounded-lg bg-white/[0.04] px-1 py-2"><div className="text-[8px] font-bold uppercase text-slate-600">{label}</div><div className={`mt-1 text-sm font-black ${danger ? 'text-rose-300' : strong ? 'text-cyan-200' : 'text-slate-300'}`}>{signed && value > 0 ? '+' : ''}{value}</div></div>;
}
