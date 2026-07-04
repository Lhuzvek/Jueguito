import { describe, expect, it } from 'vitest';
import { calculateElementBonus } from '@/lib/game/rules';

describe('calculateElementBonus', () => {
  it('calculateElementBonus_returnsPlusTwoForAdvantage', () => {
    expect(calculateElementBonus('Ember', 'Moss')).toBe(2);
  });

  it('calculateElementBonus_returnsMinusTwoForDisadvantage', () => {
    expect(calculateElementBonus('Gale', 'Shade')).toBe(-2);
  });

  it('calculateElementBonus_returnsZeroForNeutral', () => {
    expect(calculateElementBonus('Ember', 'Gale')).toBe(0);
  });
});
