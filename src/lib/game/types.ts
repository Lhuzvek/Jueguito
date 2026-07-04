export type ElementId = 'Ember' | 'Rill' | 'Gale' | 'Moss' | 'Crystal' | 'Shade';

export type CardType = 'Criatura' | 'Técnica' | 'Energía' | 'Modificador';

export type CardRarity = 'Common' | 'Rare';

export type CardEffectType = 'Win+1' | 'Guard1' | 'Draw1' | 'Tie+1' | 'None';

export interface CardDefinition {
  id: string;
  name: string;
  element: ElementId;
  type: CardType;
  power: number;
  effect: CardEffectType;
  rarity: CardRarity;
}

export interface PlayerState {
  id: 'playerA' | 'playerB';
  name: string;
  hp: number;
  deck: string[];
  hand: string[];
  discarded: string[];
}

export interface RoundResolution {
  roundNumber: number;
  playerAcardId: string;
  playerBcardId: string;
  playerAValue: number;
  playerBValue: number;
  damage: number;
  damageToPlayerA: number;
  damageToPlayerB: number;
  result: 'playerA' | 'playerB' | 'tie';
  effectApplied: string;
  playerAEffect: CardEffectType;
  playerBEffect: CardEffectType;
  playerAElement: ElementId;
  playerBElement: ElementId;
  playerAPower: number;
  playerBPower: number;
  playerABonus: number;
  playerBBonus: number;
  playerAValueCombate: number;
  playerBValueCombate: number;
  playerADrewCard: boolean;
  playerBDrewCard: boolean;
  playerAHandSizeAfter: number;
  playerBHandSizeAfter: number;
}

export interface MatchState {
  roundNumber: number;
  players: Record<'playerA' | 'playerB', PlayerState>;
  history: RoundResolution[];
  winner: 'playerA' | 'playerB' | null;
  isFinished: boolean;
  lastRound?: RoundResolution;
}

export interface PlayerSelection {
  playerId: 'playerA' | 'playerB';
  cardId: string;
}
