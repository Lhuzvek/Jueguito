import { CARD_IDS } from '@/data/cards';
import { shuffleCards } from '@/lib/game/utils';

export const ONLINE_BASE_DECK_IDS = CARD_IDS.slice(0, 16);

export function createOnlineDeck(): string[] {
  return shuffleCards(ONLINE_BASE_DECK_IDS);
}
