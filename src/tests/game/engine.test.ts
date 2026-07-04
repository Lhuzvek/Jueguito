import { describe, expect, it } from 'vitest';
import { createInitialMatch, createRevanchaState, resolveRound, checkMatchEnd } from '@/lib/game/engine';
import type { MatchState } from '@/lib/game/types';
import { drawCard } from '@/lib/game/utils';

describe('engine', () => {
  it('resolveRound_applies_exact_win_damage_and_keeps_match_open', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['emberling'] },
        playerB: { ...baseMatch.players.playerB, hand: ['sunstep'] },
      },
    };
    const state = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'sunstep' });

    expect(state.roundNumber).toBe(2);
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toMatchObject({
      damageToPlayerA: 1,
      damageToPlayerB: 0,
      result: 'playerB',
      effectApplied: 'None',
    });
    expect(state.players.playerA.hp).toBe(9);
    expect(state.players.playerB.hp).toBe(10);
    expect(state.winner).toBeNull();
    expect(state.isFinished).toBe(false);
  });

  it('resolveRound_applies_guard_and_reduces_damage_to_zero', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['shadeMoth'] },
        playerB: { ...baseMatch.players.playerB, hand: ['prismWisp'] },
      },
    };
    const state = resolveRound(match, { playerId: 'playerA', cardId: 'shadeMoth' }, { playerId: 'playerB', cardId: 'prismWisp' });

    expect(state.history[0]).toMatchObject({
      damageToPlayerA: 1,
      damageToPlayerB: 0,
      result: 'playerB',
      effectApplied: 'None',
    });
    expect(state.players.playerA.hp).toBe(9);
    expect(state.players.playerB.hp).toBe(10);
  });

  it('resolveRound_draws_one_normal_card_for_each_player_and_keeps_history', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['emberling'], deck: ['sunstep', 'mossback'] },
        playerB: { ...baseMatch.players.playerB, hand: ['sunstep'], deck: ['reedrunner', 'prismWisp'] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'sunstep' });

    expect(state.players.playerA.hand).toEqual(['sunstep']);
    expect(state.players.playerB.hand).toEqual(['reedrunner']);
    expect(state.players.playerA.deck).toEqual(['mossback']);
    expect(state.players.playerB.deck).toEqual(['prismWisp']);
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toMatchObject({
      roundNumber: 1,
      playerAcardId: 'emberling',
      playerBcardId: 'sunstep',
      damageToPlayerA: 1,
      damageToPlayerB: 0,
    });
  });

  it('resolveRound_applies_Draw1_before_the_additional_normal_draw', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['heatBloom'], deck: ['emberling', 'sunstep', 'mossback', 'reedrunner'] },
        playerB: { ...baseMatch.players.playerB, hand: ['emberling'], deck: ['sunstep', 'mossback', 'reedrunner', 'prismWisp'] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'heatBloom' }, { playerId: 'playerB', cardId: 'emberling' });

    expect(state.history[0].playerADrewCard).toBe(true);
    expect(state.history[0].playerBDrewCard).toBe(false);
    expect(state.players.playerA.hand).toEqual(['emberling', 'sunstep']);
    expect(state.players.playerA.hand.length).toBe(2);
    expect(state.players.playerB.hand).toEqual(['sunstep']);
  });

  it('resolveRound_never_draws_past_the_hand_limit', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: {
          ...baseMatch.players.playerA,
          hand: ['heatBloom', 'cinderfin', 'sunstep', 'mossback', 'reedrunner'],
          deck: ['emberling', 'prismWisp'],
        },
        playerB: { ...baseMatch.players.playerB, hand: ['emberling'], deck: [] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'heatBloom' }, { playerId: 'playerB', cardId: 'emberling' });

    expect(state.players.playerA.hand).toEqual(['cinderfin', 'sunstep', 'mossback', 'reedrunner', 'emberling']);
    expect(state.players.playerA.hand).toHaveLength(5);
    expect(state.players.playerA.deck).toEqual(['prismWisp']);
    expect(state.history[0].playerADrewCard).toBe(true);
  });

  it('resolveRound_discards_played_cards_before_drawing', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['emberling'], deck: ['mossback'] },
        playerB: { ...baseMatch.players.playerB, hand: ['sunstep'], deck: ['reedrunner'] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'sunstep' });

    expect(state.players.playerA.hand).toEqual(['mossback']);
    expect(state.players.playerA.discarded).toContain('emberling');
    expect(state.players.playerB.hand).toEqual(['reedrunner']);
    expect(state.players.playerB.discarded).toContain('sunstep');
  });

  it('resolveRound_rejects_a_card_that_does_not_exist', () => {
    const match = createInitialMatch('A', 'B');

    expect(() =>
      resolveRound(match, { playerId: 'playerA', cardId: 'missing-card' }, { playerId: 'playerB', cardId: match.players.playerB.hand[0] }),
    ).toThrow('Invalid card selected');
  });

  it('resolveRound_rejects_an_existing_card_that_is_not_in_the_player_hand', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['emberling'] },
        playerB: { ...baseMatch.players.playerB, hand: ['sunstep'] },
      },
    };

    expect(() =>
      resolveRound(match, { playerId: 'playerA', cardId: 'cinderfin' }, { playerId: 'playerB', cardId: 'sunstep' }),
    ).toThrow('Selected card is not in player hand');
  });

  it('resolveRound_applies_both_Tie1_effects_on_a_tie', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['prismWisp'], deck: [] },
        playerB: { ...baseMatch.players.playerB, hand: ['staticThread'], deck: [] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'prismWisp' }, { playerId: 'playerB', cardId: 'staticThread' });

    expect(state.history[0]).toMatchObject({
      result: 'tie',
      effectApplied: 'Tie+1',
      damageToPlayerA: 1,
      damageToPlayerB: 1,
    });
    expect(state.players.playerA.hp).toBe(9);
    expect(state.players.playerB.hp).toBe(9);
  });

  it('resolveRound_sets_playerB_as_winner_when_playerA_reaches_zero_hp', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hp: 1, hand: ['emberling'] },
        playerB: { ...baseMatch.players.playerB, hp: 10, hand: ['sunstep'] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'sunstep' });

    expect(state.winner).toBe('playerB');
    expect(state.isFinished).toBe(true);
    expect(state.players.playerA.hp).toBe(0);
  });

  it('resolveRound_sets_playerA_as_winner_when_playerB_reaches_zero_hp', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['emberling'], deck: [] },
        playerB: { ...baseMatch.players.playerB, hp: 3, hand: ['mossback'], deck: [] },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'mossback' });

    expect(state.winner).toBe('playerA');
    expect(state.isFinished).toBe(true);
    expect(state.players.playerB.hp).toBeLessThanOrEqual(0);
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toMatchObject({
      roundNumber: 1,
      playerAcardId: 'emberling',
      playerBcardId: 'mossback',
      playerAValueCombate: 4,
      playerBValueCombate: 1,
      damageToPlayerB: 3,
      result: 'playerA',
      effectApplied: 'Win+1',
    });
  });

  it('resolveRound_supports_consecutive_rounds_with_short_decks', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hand: ['emberling', 'cinderfin'], deck: ['heatBloom'] },
        playerB: { ...baseMatch.players.playerB, hand: ['sunstep', 'rainroot'], deck: ['reedrunner'] },
      },
    };

    const afterRoundOne = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'sunstep' });
    const afterRoundTwo = resolveRound(afterRoundOne, { playerId: 'playerA', cardId: 'cinderfin' }, { playerId: 'playerB', cardId: 'rainroot' });

    expect(afterRoundTwo.roundNumber).toBe(3);
    expect(afterRoundTwo.history).toHaveLength(2);
    expect(afterRoundTwo.players.playerA.deck).toEqual([]);
    expect(afterRoundTwo.players.playerB.deck).toEqual([]);
    expect(afterRoundTwo.players.playerA.hand).toEqual(['heatBloom']);
    expect(afterRoundTwo.players.playerB.hand).toEqual(['reedrunner']);
    expect(afterRoundTwo.players.playerA.discarded).toEqual(['emberling', 'cinderfin']);
    expect(afterRoundTwo.players.playerB.discarded).toEqual(['sunstep', 'rainroot']);
  });

  it('checkMatchEnd_returns_winner_when_hp_is_zero_or_less', () => {
    const match = createInitialMatch('A', 'B');
    const state = {
      ...match,
      players: {
        playerA: { ...match.players.playerA, hp: 0 },
        playerB: { ...match.players.playerB, hp: 10 },
      },
    } as MatchState;

    expect(checkMatchEnd(state)).toBe('playerB');
  });

  it('drawCard_does_nothing_when_deck_is_empty', () => {
    const player = { id: 'playerA' as const, name: 'A', hp: 10, deck: [], hand: [], discarded: [] };
    const result = drawCard(player);

    expect(result).toEqual(player);
  });

  it('createRevanchaState_resets_match_state_correctly', () => {
    const match = createInitialMatch('A', 'B');
    const revancha = createRevanchaState(match);

    expect(revancha.players.playerA.hp).toBe(10);
    expect(revancha.players.playerB.hp).toBe(10);
    expect(revancha.history).toEqual([]);
    expect(revancha.roundNumber).toBe(1);
  });
});
