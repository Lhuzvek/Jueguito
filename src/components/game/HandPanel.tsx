import { GameCard } from './GameCard';
import type { CardDefinition } from '@/lib/game/types';

interface HandPanelProps {
  cards: CardDefinition[];
  onSelectCard: (cardId: string) => void;
  disabled: boolean;
  playerName: string;
  hasPreparedCard: boolean;
  position: 'top' | 'bottom';
}

export function HandPanel({ cards, onSelectCard, disabled, playerName, hasPreparedCard, position }: HandPanelProps) {
  return (
    <section aria-label={`Mano de ${playerName}`} className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">{position === 'top' ? 'Mano rival · visible por QA' : 'Tu mano local'}</span>
          <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-500">{cards.length}</span>
        </div>
        <span className={`text-[10px] font-semibold uppercase tracking-wider ${hasPreparedCard ? 'text-emerald-300' : 'text-slate-600'}`}>{hasPreparedCard ? 'Carta preparada' : 'Elegí una carta'}</span>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-sm text-slate-600">No quedan cartas en la mano.</div>
      ) : (
        <div className={`flex gap-2 overflow-x-auto px-1 pb-2 pt-2 ${position === 'bottom' ? 'xl:justify-center' : ''}`}>
          {cards.map((card) => <GameCard key={card.id} card={card} onSelect={onSelectCard} disabled={disabled} />)}
        </div>
      )}
    </section>
  );
}
