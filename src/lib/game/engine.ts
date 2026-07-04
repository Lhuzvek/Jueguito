import { INITIAL_HAND_SIZE } from './constants';
import type { MatchState, PlayerSelection } from './types';
import { createInitialPlayerState, shuffleCards } from './utils';
import { resolveRound as resolveRoundCore } from './rules';
import { applyEndOfRoundDraw, applyPostRoundEffects } from './effects';
import { CARD_DEFINITIONS } from '@/data/cards';

export function createInitialDeck(): string[] {
  const cardIds = Object.keys(CARD_DEFINITIONS);
  return shuffleCards(cardIds.slice(0, 20));
}

export function createInitialMatch(playerAName: string, playerBName: string): MatchState {
  const deck = createInitialDeck();
  return createMatchFromDecks(playerAName, playerBName, deck, deck);
}

export function createMatchFromDecks(playerAName: string, playerBName: string, playerADeck: string[], playerBDeck: string[]): MatchState {
  const playerA = createInitialPlayerState('playerA', playerAName, playerADeck);
  const playerB = createInitialPlayerState('playerB', playerBName, playerBDeck);

  const preparedPlayerA = Array.from({ length: INITIAL_HAND_SIZE }, (_, index) => {
    const next = playerA.deck[index];
    return next;
  }).filter(Boolean) as string[];

  const preparedPlayerB = Array.from({ length: INITIAL_HAND_SIZE }, (_, index) => {
    const next = playerB.deck[index];
    return next;
  }).filter(Boolean) as string[];

  const playerAWithHand = {
    ...playerA,
    hand: preparedPlayerA,
    deck: playerA.deck.slice(INITIAL_HAND_SIZE),
  };

  const playerBWithHand = {
    ...playerB,
    hand: preparedPlayerB,
    deck: playerB.deck.slice(INITIAL_HAND_SIZE),
  };

  return {
    roundNumber: 1,
    players: {
      playerA: playerAWithHand,
      playerB: playerBWithHand,
    },
    history: [],
    winner: null,
    isFinished: false,
  };
}

export function resolveRound(match: MatchState, selectionA: PlayerSelection, selectionB: PlayerSelection): MatchState {
  const cardA = CARD_DEFINITIONS[selectionA.cardId];
  const cardB = CARD_DEFINITIONS[selectionB.cardId];

  if (!cardA || !cardB) {
    throw new Error('Invalid card selected');
  }

  if (!match.players.playerA.hand.includes(selectionA.cardId) || !match.players.playerB.hand.includes(selectionB.cardId)) {
    throw new Error('Selected card is not in player hand');
  }

  const roundResolution = resolveRoundCore(match, cardA, cardB);

  const players = { ...match.players };
  const playerA = players.playerA;
  const playerB = players.playerB;

  const updatedPlayerA = {
    ...playerA,
    hp: playerA.hp - roundResolution.damageToPlayerA,
    hand: playerA.hand.filter((cardId) => cardId !== selectionA.cardId),
    discarded: [...playerA.discarded, selectionA.cardId],
  };

  const updatedPlayerB = {
    ...playerB,
    hp: playerB.hp - roundResolution.damageToPlayerB,
    hand: playerB.hand.filter((cardId) => cardId !== selectionB.cardId),
    discarded: [...playerB.discarded, selectionB.cardId],
  };

  const stateAfterCardsPlayed: MatchState = {
    ...match,
    players: {
      playerA: updatedPlayerA,
      playerB: updatedPlayerB,
    },
  };

  const stateAfterDrawEffects = applyPostRoundEffects(stateAfterCardsPlayed, roundResolution);

  const finalPlayers = {
    playerA: applyEndOfRoundDraw(stateAfterDrawEffects.players.playerA),
    playerB: applyEndOfRoundDraw(stateAfterDrawEffects.players.playerB),
  };

  const winner = finalPlayers.playerA.hp <= 0 ? 'playerB' : finalPlayers.playerB.hp <= 0 ? 'playerA' : null;

  return {
    ...match,
    roundNumber: match.roundNumber + 1,
    players: finalPlayers,
    history: [...match.history, roundResolution],
    winner,
    isFinished: Boolean(winner),
    lastRound: roundResolution,
  };
}

export function checkMatchEnd(match: MatchState): 'playerA' | 'playerB' | null {
  if (match.players.playerA.hp <= 0) {
    return 'playerB';
  }
  if (match.players.playerB.hp <= 0) {
    return 'playerA';
  }
  return null;
}

export function createRevanchaState(match: MatchState): MatchState {
  const newMatch = createInitialMatch(match.players.playerA.name, match.players.playerB.name);
  return {
    ...newMatch,
    roundNumber: 1,
  };
}
