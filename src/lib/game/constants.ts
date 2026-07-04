export const INITIAL_HP = 10;
export const INITIAL_HAND_SIZE = 4;
export const MAX_HAND_SIZE = 5;
export const DECK_SIZE = 20;
export const MAX_ROUNDS = 20;

export const ELEMENT_ADVANTAGES: Record<string, string[]> = {
  Ember: ['Moss', 'Crystal'],
  Rill: ['Ember', 'Shade'],
  Gale: ['Rill', 'Crystal'],
  Moss: ['Gale', 'Shade'],
  Crystal: ['Ember', 'Moss'],
  Shade: ['Gale', 'Rill'],
};

export const ELEMENT_DISADVANTAGES: Record<string, string[]> = {
  Ember: ['Rill', 'Shade'],
  Rill: ['Gale', 'Crystal'],
  Gale: ['Moss', 'Shade'],
  Moss: ['Ember', 'Crystal'],
  Crystal: ['Gale', 'Rill'],
  Shade: ['Crystal', 'Moss'],
};
