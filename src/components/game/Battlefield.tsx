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

        <div className={`battlefield-core ${showImpact ? 'is-impact' : ''}`} aria-hidden="true"><span>✦</span></div>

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
