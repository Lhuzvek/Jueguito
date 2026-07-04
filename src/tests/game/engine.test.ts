import { describe, expect, it } from 'vitest';
import { createInitialMatch, createRevanchaState, resolveRound, checkMatchEnd } from '@/lib/game/engine';
import type { MatchState } from '@/lib/game/types';
import { drawCard } from '@/lib/game/utils';

describe('engine', () => {
  it('resolveRound_applies_exact_win_damage_and_keeps_match_open', () => {
    const match = createInitialMatch('A', 'B');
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
    const match = createInitialMatch('A', 'B');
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

  it('resolveRound_sets_winner_when_damage_finishes_the_opponent', () => {
    const baseMatch = createInitialMatch('A', 'B');
    const match: MatchState = {
      ...baseMatch,
      players: {
        playerA: { ...baseMatch.players.playerA, hp: 1 },
        playerB: { ...baseMatch.players.playerB, hp: 10 },
      },
    };

    const state = resolveRound(match, { playerId: 'playerA', cardId: 'emberling' }, { playerId: 'playerB', cardId: 'sunstep' });

    expect(state.winner).toBe('playerB');
    expect(state.isFinished).toBe(true);
    expect(state.players.playerA.hp).toBe(0);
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
