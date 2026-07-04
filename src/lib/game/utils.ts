import { CARD_DEFINITIONS } from '@/data/cards';
import type { CardDefinition, PlayerState } from './types';

export function getCardById(cardId: string): CardDefinition {
  const card = CARD_DEFINITIONS[cardId];
  if (!card) {
    throw new Error(`Card not found: ${cardId}`);
  }
  return card;
}

export function shuffleCards(cards: string[]): string[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialPlayerState(id: 'playerA' | 'playerB', name: string, deck: string[]): PlayerState {
  return {
    id,
    name,
    hp: 10,
    deck: [...deck],
    hand: [],
    discarded: [],
  };
}

export function drawCard(player: PlayerState): PlayerState {
  if (player.hand.length >= 5 || player.deck.length === 0) {
    return player;
  }

  const [nextCard, ...rest] = player.deck;
  return {
    ...player,
    deck: rest,
    hand: [...player.hand, nextCard],
  };
}
