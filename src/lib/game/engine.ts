import { INITIAL_HAND_SIZE, MAX_HAND_SIZE } from './constants';
import type { MatchState, PlayerSelection } from './types';
import { createInitialPlayerState, drawCard, shuffleCards } from './utils';
import { resolveRound as resolveRoundCore } from './rules';
import { applyPostRoundEffects } from './effects';
import { CARD_DEFINITIONS } from '@/data/cards';

export function createInitialDeck(): string[] {
  const cardIds = Object.keys(CARD_DEFINITIONS);
  return shuffleCards(cardIds.slice(0, 20));
}

export function createInitialMatch(playerAName: string, playerBName: string): MatchState {
  const deck = createInitialDeck();
  const playerA = createInitialPlayerState('playerA', playerAName, deck);
  const playerB = createInitialPlayerState('playerB', playerBName, deck);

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

  const roundResolution = resolveRoundCore(match, cardA, cardB);

  const nextState = applyPostRoundEffects(match, roundResolution);

  const players = { ...nextState.players };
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

  const afterDrawPlayerA = roundResolution.playerADrewCard ? drawCard(updatedPlayerA) : updatedPlayerA;
  const afterDrawPlayerB = roundResolution.playerBDrewCard ? drawCard(updatedPlayerB) : updatedPlayerB;

  const finalPlayers = {
    playerA: { ...afterDrawPlayerA, hand: afterDrawPlayerA.hand.slice(0, MAX_HAND_SIZE) },
    playerB: { ...afterDrawPlayerB, hand: afterDrawPlayerB.hand.slice(0, MAX_HAND_SIZE) },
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
