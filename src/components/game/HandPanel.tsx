import type { CardDefinition } from '@/lib/game/types';

interface HandPanelProps {
  cards: CardDefinition[];
  onSelectCard: (cardId: string) => void;
  disabled: boolean;
  currentPlayerName: string;
}

export function HandPanel({ cards, onSelectCard, disabled, currentPlayerName }: HandPanelProps) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">{currentPlayerName}</h3>
        <span className="text-sm text-slate-400">{cards.length} cartas</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectCard(card.id)}
            disabled={disabled}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-left text-sm text-slate-100 transition hover:border-cyan-400 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <div className="font-semibold">{card.name}</div>
            <div className="mt-1 text-xs text-slate-400">{card.element} • {card.type}</div>
            <div className="mt-2 text-xs text-slate-300">Poder {card.power} • {card.effect}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
