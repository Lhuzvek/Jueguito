import { describe, expect, it } from 'vitest';
import { CARD_DEFINITIONS } from '@/data/cards';
import { getLocalizedCardPresentation } from '@/lib/i18n/cardPresentation';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n/types';

describe('localized card presentation', () => {
  it('provides every visible card field for all catalog cards and languages', () => {
    for (const language of SUPPORTED_LANGUAGES) {
      for (const card of Object.values(CARD_DEFINITIONS)) {
        const presentation = getLocalizedCardPresentation(card, language);

        expect(presentation.name, `${language}:${card.id}:name`).toBeTruthy();
        expect(presentation.element, `${language}:${card.id}:element`).toBeTruthy();
        expect(presentation.type, `${language}:${card.id}:type`).toBeTruthy();
        expect(presentation.rarity, `${language}:${card.id}:rarity`).toBeTruthy();
        expect(presentation.effect, `${language}:${card.id}:effect`).toBeTruthy();
      }
    }
  });

  it('keeps canonical English names and localizes Spanish and Portuguese examples', () => {
    const skyThread = CARD_DEFINITIONS.skyThread;

    expect(getLocalizedCardPresentation(skyThread, 'en').name).toBe(skyThread.name);
    expect(getLocalizedCardPresentation(skyThread, 'es')).toMatchObject({ name: 'Hilo Celeste', element: 'Viento' });
    expect(getLocalizedCardPresentation(skyThread, 'pt')).toMatchObject({ name: 'Fio Celeste', element: 'Vento' });
  });
});
