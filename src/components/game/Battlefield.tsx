'use client';

import { useState, type DragEvent } from 'react';
import { CardBack, GameCard } from './GameCard';
import { CARD_DEFINITIONS } from '@/data/cards';
import type { RoundResolution } from '@/lib/game/types';
import { useI18n } from '@/lib/i18n/useI18n';
import type { TranslationKey } from '@/lib/i18n/dictionaries';

export type RevealStage = 'prepared' | 'reveal' | 'impact' | 'settled';

interface BattlefieldProps {
  playerAName: string;
  playerBName: string;
  playerAReady: boolean;
  playerBReady: boolean;
  resolution: RoundResolution | null;
  phase: 'choosing' | 'resolved';
  revealStage?: RevealStage | null;
  canDrop?: boolean;
  draggingCardId?: string | null;
  onDropCard?: (cardId: string) => void;
}

function EmptySlot({ label }: { label: string }) {
  return <div className="played-card-slot"><div className="played-card-slot__sigil">✦</div><span>{label}</span></div>;
}

export function Battlefield({ playerAName, playerBName, playerAReady, playerBReady, resolution, phase, revealStage = null, canDrop = false, draggingCardId = null, onDropCard }: BattlefieldProps) {
  const { t } = useI18n();
  const [dragOver, setDragOver] = useState(false);
  const cardA = resolution ? CARD_DEFINITIONS[resolution.playerAcardId] : null;
  const cardB = resolution ? CARD_DEFINITIONS[resolution.playerBcardId] : null;
  const resolved = phase === 'resolved' && resolution;
  const cinematicStage = revealStage ?? (resolved ? 'settled' : null);
  const resultLabel = resolution?.result === 'tie'
    ? t('battlefield.tie')
    : resolution
      ? t('battlefield.roundFor', { name: resolution.result === 'playerA' ? playerAName : playerBName })
      : t('battlefield.preparation');

  function handleDragOver(event: DragEvent<HTMLElement>) {
    if (!canDrop || !draggingCardId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOver(true);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragOver(false);
    if (!canDrop || !onDropCard) return;
    const cardId = event.dataTransfer.getData('text/card-id');
    if (cardId) onDropCard(cardId);
  }

  const showPrepared = cinematicStage === 'prepared';
  const showCards = Boolean(cinematicStage && cinematicStage !== 'prepared' && cardA && cardB);
  const showImpact = cinematicStage === 'impact';
  const showCalculation = cinematicStage === 'impact' || cinematicStage === 'settled';

  return (
    <section
      className={`elemental-battlefield ${dragOver ? 'is-drop-active' : ''} ${showImpact ? 'is-impacting' : ''}`}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragOver(false); }}
      onDrop={handleDrop}
    >
      <div className="battlefield-crack battlefield-crack--ember" />
      <div className="battlefield-crack battlefield-crack--rill" />
      <svg className="battlefield-fractures" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="ember-fracture" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ff9b54"/><stop offset="1" stopColor="#7c2412" stopOpacity="0"/></linearGradient>
          <linearGradient id="rill-fracture" x1="1" y1="1" x2="0" y2="0"><stop stopColor="#67e8f9"/><stop offset="1" stopColor="#075985" stopOpacity="0"/></linearGradient>
        </defs>
        <g className="fracture fracture--ember" stroke="url(#ember-fracture)">
          <path d="M0 34 L132 48 L188 88 L292 70 L355 111 L438 92" />
          <path d="M188 88 L164 142 L99 171" />
          <path d="M292 70 L318 28 L360 0" />
          <path d="M355 111 L386 157 L452 175" />
        </g>
        <g className="fracture fracture--rill" stroke="url(#rill-fracture)">
          <path d="M1000 466 L864 450 L806 408 L701 431 L644 386 L550 411" />
          <path d="M806 408 L831 354 L904 326" />
          <path d="M701 431 L680 475 L642 500" />
          <path d="M644 386 L610 340 L546 323" />
        </g>
      </svg>
      <div className="battlefield-axis battlefield-axis--vertical" />
      <div className="battlefield-axis battlefield-axis--horizontal" />
      <header className="battlefield-heading">
        <span>{t('battlefield.zone')}</span>
        <strong>{showCalculation ? resultLabel : t(cinematicStage ? `reveal.${cinematicStage}` as TranslationKey : 'battlefield.preparation')}</strong>
      </header>

      <div className="battlefield-duel">
        <div className="battlefield-combatant">
          <span className="battlefield-combatant__name">{playerAName}</span>
          {showPrepared ? <CardBack /> : showCards && cardA ? <div className="card-reveal"><GameCard card={cardA} size="battlefield" revealed /></div> : playerAReady ? <CardBack /> : <EmptySlot label={t('battlefield.waiting')} />}
        </div>

        <div className={`battlefield-core ${showImpact ? 'is-impact' : ''}`} aria-hidden="true"><i /><span>✦</span></div>

        <div className="battlefield-combatant">
          <span className="battlefield-combatant__name">{playerBName}</span>
          {showPrepared ? <CardBack /> : showCards && cardB ? <div className="card-reveal"><GameCard card={cardB} size="battlefield" revealed /></div> : playerBReady ? <CardBack /> : <EmptySlot label={t('battlefield.waiting')} />}
        </div>
      </div>

      {canDrop && draggingCardId && (
        <div className={`battlefield-drop-prompt ${dragOver ? 'is-active' : ''}`}>
          <span>＋</span><strong>{t('drag.dropHere')}</strong><small>{t('drag.release')}</small>
        </div>
      )}

      {showCalculation && resolution && (
        <div className="battle-result-strip round-feedback">
          <CombatStats power={resolution.playerAPower} bonus={resolution.playerABonus} value={resolution.playerAValueCombate} damage={resolution.damageToPlayerA} />
          <div className="battle-result-strip__effect"><span>{t('battlefield.effect', { effect: t(`card.effect.${resolution.effectApplied}` as TranslationKey) })}</span><strong>{resolution.playerAValueCombate} : {resolution.playerBValueCombate}</strong></div>
          <CombatStats power={resolution.playerBPower} bonus={resolution.playerBBonus} value={resolution.playerBValueCombate} damage={resolution.damageToPlayerB} />
        </div>
      )}
    </section>
  );
}

function CombatStats({ power, bonus, value, damage }: { power: number; bonus: number; value: number; damage: number }) {
  const { t } = useI18n();
  return (
    <div className="combat-stats">
      <Stat label={t('battlefield.base')} value={power} />
      <Stat label={t('battlefield.bonus')} value={bonus} signed />
      <Stat label={t('battlefield.value')} value={value} strong />
      <Stat label={t('battlefield.damage')} value={damage} danger />
    </div>
  );
}

function Stat({ label, value, signed = false, strong = false, danger = false }: { label: string; value: number; signed?: boolean; strong?: boolean; danger?: boolean }) {
  return <div className={`combat-stat ${strong ? 'is-strong' : ''} ${danger ? 'is-danger' : ''}`}><span>{label}</span><strong>{signed && value > 0 ? '+' : ''}{value}</strong></div>;
}
