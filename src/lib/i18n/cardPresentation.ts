import type { CardDefinition } from '@/lib/game/types';
import { getDictionary, type TranslationKey } from './dictionaries';
import type { Language } from './types';

export interface LocalizedCardPresentation {
  name: string;
  element: string;
  type: string;
  rarity: string;
  effect: string;
}

export function getLocalizedCardPresentation(card: CardDefinition, language: Language): LocalizedCardPresentation {
  const dictionary = getDictionary(language);
  const translate = (key: string) => dictionary[key as TranslationKey];

  return {
    name: translate(`card.name.${card.id}`),
    element: translate(`card.element.${card.element}`),
    type: translate(`card.type.${card.type}`),
    rarity: translate(`card.rarity.${card.rarity}`),
    effect: translate(`card.effect.${card.effect}`),
  };
}
