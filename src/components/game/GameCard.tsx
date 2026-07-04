import type { CSSProperties, DragEvent } from 'react';
import type { CardDefinition, ElementId } from '@/lib/game/types';
import { useI18n } from '@/lib/i18n/useI18n';
import { getLocalizedCardPresentation } from '@/lib/i18n/cardPresentation';

interface GameCardProps {
  card: CardDefinition;
  onSelect?: (cardId: string) => void;
  onInspect?: (card: CardDefinition) => void;
  onDragStart?: (cardId: string) => void;
  onDragEnd?: () => void;
  disabled?: boolean;
  selected?: boolean;
  dragging?: boolean;
  revealed?: boolean;
  size?: 'hand' | 'battlefield' | 'detail';
}

const elementTheme: Record<ElementId, { color: string; deep: string; glyph: string }> = {
  Ember: { color: '#fb6a2a', deep: '#7c2412', glyph: '△' },
  Rill: { color: '#38bdf8', deep: '#075985', glyph: '≈' },
  Gale: { color: '#67e8f9', deep: '#155e75', glyph: '〰' },
  Moss: { color: '#65d46e', deep: '#23612c', glyph: '◇' },
  Crystal: { color: '#c4a7ff', deep: '#5b3c8c', glyph: '✦' },
  Shade: { color: '#e879f9', deep: '#701a75', glyph: '◐' },
};

export function GameCard({ card, onSelect, onInspect, onDragStart, onDragEnd, disabled = false, selected = false, dragging = false, revealed = false, size = 'hand' }: GameCardProps) {
  const { language, t } = useI18n();
  const presentation = getLocalizedCardPresentation(card, language);
  const theme = elementTheme[card.element];
  const interactive = Boolean(onInspect || onSelect);
  const draggable = Boolean(onDragStart && !disabled);
  const style = { '--element-color': theme.color, '--element-deep': theme.deep } as CSSProperties;
  const classes = `game-card game-card--${size} ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''} ${dragging ? 'is-dragging' : ''} ${revealed ? 'is-revealed' : ''}`;
  const ariaLabel = onInspect ? t('card.inspect', { name: presentation.name }) : t('card.choose', { name: presentation.name });

  const content = (
    <>
      <div className="game-card__aura" />
      <div className="game-card__frame-corner game-card__frame-corner--tl" />
      <div className="game-card__frame-corner game-card__frame-corner--br" />
      <div className="game-card__topline">
        <span className="game-card__element"><span aria-hidden="true">{theme.glyph}</span>{presentation.element}</span>
        <span className="game-card__power" aria-label={`${t('card.power')}: ${card.power}`}>{card.power}</span>
      </div>
      <div className="game-card__art" aria-hidden="true">
        <div className="game-card__orbit game-card__orbit--outer" />
        <div className="game-card__orbit game-card__orbit--inner" />
        <span className="game-card__sigil">{theme.glyph}</span>
      </div>
      <div className="game-card__body">
        <h3 className="game-card__name">{presentation.name}</h3>
        <div className="game-card__meta"><span>{presentation.type}</span><span>{presentation.rarity}</span></div>
        <p className="game-card__effect">{presentation.effect}</p>
      </div>
      {draggable && <span className="game-card__drag-hint" aria-hidden="true">⋮⋮</span>}
    </>
  );

  function handleDragStart(event: DragEvent<HTMLButtonElement>) {
    if (!onDragStart || disabled) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/card-id', card.id);
    onDragStart(card.id);
  }

  if (interactive) {
    return (
      <button
        type="button"
        className={classes}
        style={style}
        disabled={disabled && !onInspect}
        aria-label={ariaLabel}
        aria-pressed={onSelect ? selected : undefined}
        draggable={draggable}
        onDragStart={handleDragStart}
        onDragEnd={onDragEnd}
        onClick={() => onInspect ? onInspect(card) : onSelect?.(card.id)}
      >
        {content}
      </button>
    );
  }

  return <article className={classes} style={style} aria-label={presentation.name}>{content}</article>;
}

export function CardBack({ label, compact = false, mini = false }: { label?: string; compact?: boolean; mini?: boolean }) {
  const { t } = useI18n();
  const size = mini ? 'card-back--mini' : compact ? 'card-back--compact' : 'card-back--battlefield';

  return (
    <div className={`card-back card-back-enter ${size}`} aria-label={label ?? t('battlefield.preparedCard')}>
      <div className="card-back__inset" />
      <div className="card-back__sigil"><span>✦</span></div>
      {!mini && <div className="card-back__label">{label ?? t('battlefield.preparedCard')}</div>}
    </div>
  );
}
