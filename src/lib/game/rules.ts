import { ELEMENT_ADVANTAGES, ELEMENT_DISADVANTAGES } from './constants';
import type { CardDefinition, MatchState, RoundResolution } from './types';

export function calculateElementBonus(attackingElement: string, defendingElement: string): number {
  if (ELEMENT_ADVANTAGES[attackingElement]?.includes(defendingElement)) {
    return 2;
  }

  if (ELEMENT_DISADVANTAGES[attackingElement]?.includes(defendingElement)) {
    return -2;
  }

  return 0;
}

export function resolveRound(
  match: MatchState,
  cardA: CardDefinition,
  cardB: CardDefinition,
): RoundResolution {
  const playerA = match.players.playerA;
  const playerB = match.players.playerB;
  const playerABonus = calculateElementBonus(cardA.element, cardB.element);
  const playerBBonus = calculateElementBonus(cardB.element, cardA.element);
  const playerAValueCombate = cardA.power + playerABonus;
  const playerBValueCombate = cardB.power + playerBBonus;

  let result: 'playerA' | 'playerB' | 'tie' = 'tie';
  let damageToPlayerA = 0;
  let damageToPlayerB = 0;
  let effectApplied = 'None';

  if (playerAValueCombate > playerBValueCombate) {
    result = 'playerA';
    let damageBase = playerAValueCombate - playerBValueCombate;
    if (cardA.effect === 'Win+1') {
      damageBase += 1;
      effectApplied = 'Win+1';
    }

    if (cardB.effect === 'Guard1') {
      damageBase = Math.max(0, damageBase - 1);
    }

    damageToPlayerB = damageBase;
  } else if (playerBValueCombate > playerAValueCombate) {
    result = 'playerB';
    let damageBase = playerBValueCombate - playerAValueCombate;
    if (cardB.effect === 'Win+1') {
      damageBase += 1;
      effectApplied = 'Win+1';
    }

    if (cardA.effect === 'Guard1') {
      damageBase = Math.max(0, damageBase - 1);
    }

    damageToPlayerA = damageBase;
  } else {
    result = 'tie';
    if (cardA.effect === 'Tie+1' && cardB.effect === 'Tie+1') {
      damageToPlayerA = 1;
      damageToPlayerB = 1;
      effectApplied = 'Tie+1';
    } else if (cardA.effect === 'Tie+1') {
      damageToPlayerB = 1;
      effectApplied = 'Tie+1';
    } else if (cardB.effect === 'Tie+1') {
      damageToPlayerA = 1;
      effectApplied = 'Tie+1';
    }

    if (cardA.effect === 'Guard1' && damageToPlayerA > 0) {
      damageToPlayerA = Math.max(0, damageToPlayerA - 1);
    }
    if (cardB.effect === 'Guard1' && damageToPlayerB > 0) {
      damageToPlayerB = Math.max(0, damageToPlayerB - 1);
    }
  }

  const nextPlayerA = { ...playerA, hp: playerA.hp - damageToPlayerA, hand: playerA.hand.filter((cardId) => cardId !== cardA.id), discarded: [...playerA.discarded, cardA.id] };
  const nextPlayerB = { ...playerB, hp: playerB.hp - damageToPlayerB, hand: playerB.hand.filter((cardId) => cardId !== cardB.id), discarded: [...playerB.discarded, cardB.id] };

  const roundResolution: RoundResolution = {
    roundNumber: match.roundNumber,
    playerAcardId: cardA.id,
    playerBcardId: cardB.id,
    playerAValue: playerAValueCombate,
    playerBValue: playerBValueCombate,
    damage: damageToPlayerA + damageToPlayerB,
    damageToPlayerA,
    damageToPlayerB,
    result,
    effectApplied,
    playerAEffect: cardA.effect,
    playerBEffect: cardB.effect,
    playerAElement: cardA.element,
    playerBElement: cardB.element,
    playerAPower: cardA.power,
    playerBPower: cardB.power,
    playerABonus,
    playerBBonus,
    playerAValueCombate,
    playerBValueCombate,
    playerADrewCard: false,
    playerBDrewCard: false,
    playerAHandSizeAfter: nextPlayerA.hand.length,
    playerBHandSizeAfter: nextPlayerB.hand.length,
  };

  return roundResolution;
}
