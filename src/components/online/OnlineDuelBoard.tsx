'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Battlefield, type RevealStage } from '@/components/game/Battlefield';
import { CardBack, GameCard } from '@/components/game/GameCard';
import { CardDetailOverlay } from '@/components/game/CardDetailOverlay';
import { ElementalBackdrop } from '@/components/game/ElementalBackdrop';
import { RoundHistory } from '@/components/game/RoundHistory';
import { TurnStatus } from '@/components/game/TurnStatus';
import { CARD_DEFINITIONS } from '@/data/cards';
import type { CardDefinition } from '@/lib/game/types';
import type { MatchView, PublicPlayerView } from '@/lib/online/contracts';
import { useI18n } from '@/lib/i18n/useI18n';

interface OnlineDuelBoardProps {
  session: Session;
  view: MatchView;
  onViewChange: (view: MatchView) => void;
  onRefresh: () => Promise<void>;
  onExit: () => Promise<void>;
}

async function submitCard(session: Session, view: MatchView, cardId: string): Promise<MatchView> {
  const response = await fetch(`/api/matches/${view.public.matchId}/select`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ cardId, expectedStateVersion: view.public.stateVersion, idempotencyKey: crypto.randomUUID() }),
  });
  const body = (await response.json()) as MatchView | { error: string };
  if (!response.ok) throw new Error('error' in body ? body.error : 'request_failed');
  return body as MatchView;
}

function PlayerVitals({ player, displayedHp, opponent = false }: { player: PublicPlayerView; displayedHp: number; opponent?: boolean }) {
  const { t } = useI18n();
  const initials = player.nickname.slice(0, 2).toUpperCase();
  return (
    <section className={`duelist-vitals ${opponent ? 'duelist-vitals--opponent' : 'duelist-vitals--self'}`}>
      <div className="duelist-vitals__identity">
        <span className="duelist-vitals__avatar">{initials}</span>
        <div><small>{opponent ? t('quickplay.opponent') : t('quickplay.you')}</small><h2>{player.nickname}</h2></div>
      </div>
      <div className="duelist-vitals__hp" aria-label={`${displayedHp} ${t('common.hp')}`}><span>{displayedHp}</span><small>{t('common.hp')}</small><i style={{ width: `${Math.max(0, Math.min(100, displayedHp * 10))}%` }} /></div>
      <dl className="duelist-vitals__counts">
        <div><dt>{t('quickplay.handCount')}</dt><dd>{player.handCount}</dd></div>
        <div><dt>{t('player.deck')}</dt><dd>{player.deckCount}</dd></div>
        <div><dt>{t('player.discard')}</dt><dd>{player.discardCount}</dd></div>
      </dl>
      <div className={`duelist-vitals__ready ${player.hasSelected ? 'is-ready' : ''}`}><span />{t(player.hasSelected ? 'player.prepared' : 'player.choosing')}</div>
      {opponent && (
        <div className="opponent-hand" aria-label={t('quickplay.hiddenHand')}>
          {Array.from({ length: Math.min(player.handCount, 5) }, (_, index) => <div key={index} style={{ '--card-index': index } as React.CSSProperties}><CardBack mini /></div>)}
        </div>
      )}
    </section>
  );
}

export function OnlineDuelBoard({ session, view, onViewChange, onRefresh, onExit }: OnlineDuelBoardProps) {
  const { t } = useI18n();
  const own = view.public.players.find((player) => player.playerId === view.private.playerId)!;
  const opponent = view.public.players.find((player) => player.playerId !== view.private.playerId)!;
  const playerA = view.public.players.find((player) => player.side === 'playerA')!;
  const playerB = view.public.players.find((player) => player.side === 'playerB')!;
  const lastRound = view.public.lastRound;
  const lastRoundNumber = lastRound?.roundNumber ?? null;
  const ownRoundDamage = lastRound ? (own.side === 'playerA' ? lastRound.damageToPlayerA : lastRound.damageToPlayerB) : 0;
  const opponentRoundDamage = lastRound ? (opponent.side === 'playerA' ? lastRound.damageToPlayerA : lastRound.damageToPlayerB) : 0;
  const lastAnimatedRound = useRef<number | null>(null);
  const [pendingCardId, setPendingCardId] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealStage, setRevealStage] = useState<RevealStage | null>(lastRound ? 'prepared' : null);
  const [displayedOwnHp, setDisplayedOwnHp] = useState(own.hp);
  const [displayedOpponentHp, setDisplayedOpponentHp] = useState(opponent.hp);
  const cards = useMemo(() => view.private.hand.map((id) => CARD_DEFINITIONS[id]).filter(Boolean), [view.private.hand]);
  const hasUnanimatedRound = Boolean(lastRoundNumber && lastAnimatedRound.current !== lastRoundNumber);
  const effectiveRevealStage = revealStage ?? (hasUnanimatedRound ? 'prepared' : null);
  const canPlay = !effectiveRevealStage && !submitting && view.private.availableActions.includes('select_card');

  useEffect(() => {
    if (!lastRoundNumber || lastAnimatedRound.current === lastRoundNumber) return;

    lastAnimatedRound.current = lastRoundNumber;
    setDisplayedOwnHp(own.hp + ownRoundDamage);
    setDisplayedOpponentHp(opponent.hp + opponentRoundDamage);
    setRevealStage('prepared');
    const reveal = window.setTimeout(() => setRevealStage('reveal'), 420);
    const impact = window.setTimeout(() => {
      setRevealStage('impact');
      setDisplayedOwnHp(own.hp);
      setDisplayedOpponentHp(opponent.hp);
    }, 1180);
    const settled = window.setTimeout(() => setRevealStage('settled'), 2050);
    const complete = window.setTimeout(() => setRevealStage(null), 3000);
    return () => [reveal, impact, settled, complete].forEach((timeout) => window.clearTimeout(timeout));
  }, [lastRoundNumber, opponent.hp, opponentRoundDamage, own.hp, ownRoundDamage]);

  async function playCard(cardId: string) {
    if (!canPlay || !view.private.hand.includes(cardId)) return;
    setSubmitting(true);
    setDraggingCardId(null);
    setPendingCardId(cardId);
    setError(null);
    try {
      onViewChange(await submitCard(session, view, cardId));
      setPendingCardId(null);
    } catch (selectionError) {
      setError(selectionError instanceof Error ? selectionError.message : 'request_failed');
      await onRefresh().catch(() => undefined);
    } finally {
      setSubmitting(false);
    }
  }

  const status = effectiveRevealStage
    ? 'resolving'
    : own.hasSelected
      ? 'waiting'
      : opponent.hasSelected
        ? 'opponentReady'
        : 'choose';

  if (view.public.roundState === 'finished' && !effectiveRevealStage) {
    const won = view.public.winnerPlayerId === view.private.playerId;
    return (
      <main className={`duel-result-page ${won ? 'is-victory' : 'is-defeat'}`}>
        <ElementalBackdrop />
        <section className="duel-result-card">
          <div className="duel-result-card__burst"><span>{won ? '✦' : '◇'}</span></div>
          <p>{t('result.finished')}</p>
          <h1>{t(won ? 'quickplay.victory' : 'quickplay.defeat')}</h1>
          <span>{t('quickplay.finished')}</span>
          <button className="duel-primary-action" onClick={() => void onExit()} type="button">{t('quickplay.playAgain')}</button>
        </section>
      </main>
    );
  }

  return (
    <main className="duel-page">
      <ElementalBackdrop />
      <header className="duel-topbar">
        <div className="duel-brand"><span>✦</span><div><small>{t('quickplay.online')}</small><h1>{t('duel.title')}</h1></div></div>
        <div className="duel-topbar__actions">
          <button type="button" className="history-mobile-trigger" onClick={() => setHistoryOpen(true)} aria-label={t('history.open')}>☰<span>{t('history.title')}</span></button>
          <span className="connection-pill"><i />{t('quickplay.connected')}</span>
        </div>
      </header>

      <div className="duel-layout">
        <section className="duel-main-stage">
          <div className="duel-arena-shell">
            <div className="duel-arena-shell__edge duel-arena-shell__edge--ember" aria-hidden="true"><span>△</span></div>
            <div className="duel-arena-shell__edge duel-arena-shell__edge--rill" aria-hidden="true"><span>≈</span></div>
            <PlayerVitals player={opponent} displayedHp={displayedOpponentHp} opponent />
            <div className="battlefield-wrap">
              <Battlefield
                playerAName={playerA.nickname}
                playerBName={playerB.nickname}
                playerAReady={playerA.hasSelected}
                playerBReady={playerB.hasSelected}
                resolution={lastRound}
                phase={effectiveRevealStage ? 'resolved' : 'choosing'}
                revealStage={effectiveRevealStage}
                canDrop={canPlay}
                draggingCardId={draggingCardId}
                onDropCard={(cardId) => void playCard(cardId)}
              />
              <TurnStatus round={view.public.roundNumber} status={status} />
            </div>
            <PlayerVitals player={own} displayedHp={displayedOwnHp} />

            <section className="player-hand-zone" aria-label={t('hand.aria', { name: own.nickname })}>
            <div className="player-hand-zone__header">
              <div><span>{t('hand.local')}</span><small>{t('card.clickToInspect')}</small></div>
              <p>{view.private.selectedCardId ? t('quickplay.selectionLocked') : draggingCardId ? t('drag.dropHere') : pendingCardId ? t('quickplay.readyToSend') : t('quickplay.chooseCard')}</p>
            </div>
            <div className="player-hand-cards">
              {cards.map((card) => (
                <GameCard
                  key={card.id}
                  card={card}
                  onInspect={setInspectedCard}
                  onDragStart={setDraggingCardId}
                  onDragEnd={() => setDraggingCardId(null)}
                  selected={pendingCardId === card.id || view.private.selectedCardId === card.id}
                  dragging={draggingCardId === card.id}
                  disabled={!canPlay}
                />
              ))}
            </div>
            <div className="player-hand-zone__footer">
              <span className={`turn-message turn-message--${status}`}><i />{t(`turn.message.${status}`)}</span>
              <button className="duel-primary-action" disabled={!pendingCardId || !canPlay} onClick={() => pendingCardId && void playCard(pendingCardId)} type="button">{submitting ? t('quickplay.sending') : t('quickplay.confirm')}</button>
            </div>
            {error && <p className="duel-error" role="alert">{t('quickplay.actionError')}</p>}
            </section>
          </div>
        </section>

        <RoundHistory history={view.public.history} playerAName={playerA.nickname} playerBName={playerB.nickname} mobileOpen={historyOpen} onClose={() => setHistoryOpen(false)} />
      </div>

      <CardDetailOverlay card={inspectedCard} canChoose={canPlay} onChoose={setPendingCardId} onClose={() => setInspectedCard(null)} />
    </main>
  );
}
