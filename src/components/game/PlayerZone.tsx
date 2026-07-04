import { HandPanel } from './HandPanel';
import { INITIAL_HP } from '@/lib/game/constants';
import type { CardDefinition, PlayerState } from '@/lib/game/types';
import { useI18n } from '@/lib/i18n/useI18n';

interface PlayerZoneProps {
  player: PlayerState;
  cards: CardDefinition[];
  role: 'rival' | 'local';
  hasPreparedCard: boolean;
  disabled: boolean;
  onSelectCard: (cardId: string) => void;
}

function CardPile({ kind, count }: { kind: 'deck' | 'discard'; count: number }) {
  const { t } = useI18n();
  const label = t(kind === 'deck' ? 'player.deck' : 'player.discard');

  return (
    <div className="flex items-center gap-2" aria-label={t('player.pileAria', { kind: label, count })}>
      <div className="relative h-10 w-7">
        <div className="absolute inset-0 translate-x-1 -translate-y-1 rounded-md border border-slate-700 bg-slate-900" />
        <div className={`absolute inset-0 rounded-md border ${kind === 'deck' ? 'border-cyan-400/30 bg-cyan-950/60' : 'border-slate-600 bg-slate-800/80'}`} />
        <div className="absolute inset-0 grid place-items-center text-xs font-black text-white">{count}</div>
      </div>
      <div><div className="text-[8px] font-bold uppercase tracking-wider text-slate-600">{label}</div><div className="text-[10px] text-slate-400">{t('player.cards', { count })}</div></div>
    </div>
  );
}

export function PlayerZone({ player, cards, role, hasPreparedCard, disabled, onSelectCard }: PlayerZoneProps) {
  const { t } = useI18n();
  const hpPercentage = Math.max(0, Math.min(100, (player.hp / INITIAL_HP) * 100));
  const isLocal = role === 'local';

  return (
    <section className={`rounded-[1.5rem] border p-3 sm:p-4 ${isLocal ? 'border-cyan-400/20 bg-cyan-950/10' : 'border-violet-400/20 bg-violet-950/10'}`}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border text-xs font-black ${isLocal ? 'border-cyan-300/30 bg-cyan-300/10 text-cyan-100' : 'border-violet-300/30 bg-violet-300/10 text-violet-100'}`}>{player.name.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h2 className="truncate text-base font-black text-white">{player.name}</h2><span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-500">{t(isLocal ? 'player.local' : 'player.opponent')}</span></div>
            <div className="mt-1 flex items-center gap-2"><span className="text-[11px] font-bold text-white">{player.hp}/{INITIAL_HP} {t('common.hp')}</span><div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full transition-all duration-500 ${isLocal ? 'bg-cyan-300' : 'bg-violet-300'}`} style={{ width: `${hpPercentage}%` }} /></div></div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <CardPile kind="deck" count={player.deck.length} />
          <CardPile kind="discard" count={player.discarded.length} />
          <div className={`rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${hasPreparedCard ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border-slate-700 text-slate-500'}`}>{t(hasPreparedCard ? 'player.prepared' : 'player.choosing')}</div>
        </div>
      </div>

      <div className="mt-2 border-t border-white/[0.06] pt-2">
        <HandPanel cards={cards} onSelectCard={onSelectCard} disabled={disabled} playerName={player.name} hasPreparedCard={hasPreparedCard} position={isLocal ? 'bottom' : 'top'} />
      </div>
    </section>
  );
}
