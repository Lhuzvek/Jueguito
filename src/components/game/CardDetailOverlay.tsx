'use client';

import { useEffect, useRef } from 'react';
import type { CardDefinition } from '@/lib/game/types';
import { GameCard } from './GameCard';
import { getLocalizedCardPresentation } from '@/lib/i18n/cardPresentation';
import { useI18n } from '@/lib/i18n/useI18n';

interface CardDetailOverlayProps {
  card: CardDefinition | null;
  canChoose?: boolean;
  onChoose?: (cardId: string) => void;
  onClose: () => void;
}

export function CardDetailOverlay({ card, canChoose = false, onChoose, onClose }: CardDetailOverlayProps) {
  const { language, t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!card) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [card, onClose]);

  if (!card) return null;
  const presentation = getLocalizedCardPresentation(card, language);

  return (
    <div className="card-detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) onClose(); }}>
      <section className="card-detail-panel" role="dialog" aria-modal="true" aria-labelledby="card-detail-title">
        <button ref={closeRef} className="card-detail-close" type="button" onClick={onClose} aria-label={t('card.closeDetail')}>×</button>
        <div className="card-detail-card"><GameCard card={card} size="detail" revealed /></div>
        <div className="card-detail-copy">
          <p className="card-detail-kicker">{presentation.element} · {presentation.rarity}</p>
          <h2 id="card-detail-title">{presentation.name}</h2>
          <div className="card-detail-stats">
            <span><b>{card.power}</b>{t('card.power')}</span>
            <span><b>{presentation.type}</b>{t('card.typeLabel')}</span>
          </div>
          <div className="card-detail-effect"><span>{t('card.effectLabel')}</span><p>{presentation.effect}</p></div>
          {canChoose && onChoose && <button className="duel-primary-action" type="button" onClick={() => { onChoose(card.id); onClose(); }}>{t('card.prepareThis')}</button>}
          <p className="card-detail-help">{t('card.closeHelp')}</p>
        </div>
      </section>
    </div>
  );
}
