import { describe, expect, it } from 'vitest';
import { CARD_IDS } from '@/data/cards';
import { createMatchFromDecks } from '@/lib/game/engine';
import { ONLINE_BASE_DECK_IDS, createOnlineDeck } from '@/lib/online/deck';
import { projectMatchView, type MatchMember } from '@/lib/online/projections';

const members: [MatchMember, MatchMember] = [
  { playerId: 'user-a', nickname: 'A', side: 'playerA' },
  { playerId: 'user-b', nickname: 'B', side: 'playerB' },
];

describe('online match projections', () => {
  it('creates the approved 16-card base deck without changing catalog IDs', () => {
    const deck = createOnlineDeck();
    expect(deck).toHaveLength(16);
    expect(new Set(deck)).toEqual(new Set(ONLINE_BASE_DECK_IDS));
    expect(ONLINE_BASE_DECK_IDS).toEqual(CARD_IDS.slice(0, 16));
  });

  it('exposes only the viewer hand and never the opponent selection', () => {
    const deckA = CARD_IDS.slice(0, 8);
    const deckB = CARD_IDS.slice(16, 24);
    const state = createMatchFromDecks('A', 'B', deckA, deckB);
    const ownSelection = state.players.playerA.hand[0];
    const enemySelection = state.players.playerB.hand[0];
    const view = projectMatchView(
      'match-1',
      1,
      state,
      members,
      'user-a',
      new Map([['playerA', ownSelection], ['playerB', enemySelection]]),
    );
    const serialized = JSON.stringify(view);

    expect(view.private.hand).toEqual(state.players.playerA.hand);
    expect(view.private.selectedCardId).toBe(ownSelection);
    expect(view.public.players.find((player) => player.side === 'playerB')).toMatchObject({
      handCount: state.players.playerB.hand.length,
      hasSelected: true,
    });
    expect(serialized).not.toContain(enemySelection);
    expect(serialized).not.toContain('enemyHand');
    expect(serialized).not.toContain('enemySelectedCard');
    expect(serialized).not.toContain('futureDraw');
  });

  it('rejects a viewer who is not a match member', () => {
    const state = createMatchFromDecks('A', 'B', CARD_IDS.slice(0, 8), CARD_IDS.slice(8, 16));
    expect(() => projectMatchView('match-1', 1, state, members, 'outsider', new Map())).toThrow('Player does not belong to match');
  });
});
