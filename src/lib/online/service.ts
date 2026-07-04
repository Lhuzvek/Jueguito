import type { SupabaseClient } from '@supabase/supabase-js';
import { createMatchFromDecks, resolveRound } from '@/lib/game/engine';
import type { MatchState } from '@/lib/game/types';
import { createOnlineDeck } from './deck';
import { projectMatchView, type MatchMember } from './projections';
import type { MatchView, PlayerSide, QuickplayResult, SelectCardIntent } from './contracts';

interface QuickplayRpcResult {
  status: 'waiting' | 'matched';
  match_id: string | null;
}

interface MatchRow {
  id: string;
  status: 'initializing' | 'active' | 'resolving' | 'finished';
  state: MatchState | null;
  state_version: number;
  round_number: number;
}

interface MatchPlayerRow {
  player_id: string;
  nickname: string;
  side: PlayerSide;
}

interface SelectionRow {
  side: PlayerSide;
  card_id: string;
}

interface SubmitSelectionResult {
  ready_to_resolve: boolean;
}

interface ResolutionClaim {
  state: MatchState;
  player_a_card_id: string;
  player_b_card_id: string;
  state_version: number;
  round_number: number;
}

function singleRpcResult<T>(data: unknown): T {
  const value = Array.isArray(data) ? data[0] : data;
  if (!value) throw new Error('Database function returned no result');
  return value as T;
}

export class SupabaseMatchService {
  constructor(private readonly database: SupabaseClient) {}

  async joinQuickplay(playerId: string, nickname: string): Promise<QuickplayResult> {
    const { data, error } = await this.database.rpc('join_quickplay', {
      p_player_id: playerId,
      p_nickname: nickname,
    });
    if (error) throw error;
    const result = singleRpcResult<QuickplayRpcResult>(data);
    if (result.status === 'matched' && result.match_id) await this.initializeMatch(result.match_id);
    return { status: result.status, matchId: result.match_id };
  }

  async leaveQuickplay(playerId: string): Promise<void> {
    const { error } = await this.database.from('quickplay_queue').delete().eq('player_id', playerId);
    if (error) throw error;
  }

  async initializeMatch(matchId: string): Promise<void> {
    const { data: matchData, error: matchError } = await this.database
      .from('matches')
      .select('id,status,state,state_version,round_number')
      .eq('id', matchId)
      .single();
    if (matchError) throw matchError;
    const match = matchData as MatchRow;
    if (match.state || match.status !== 'initializing') return;

    const members = await this.loadMembers(matchId);
    const playerA = members.find((member) => member.side === 'playerA');
    const playerB = members.find((member) => member.side === 'playerB');
    if (!playerA || !playerB) throw new Error('Match does not have two players');

    const state = createMatchFromDecks(playerA.nickname, playerB.nickname, createOnlineDeck(), createOnlineDeck());
    const { data: initialized, error } = await this.database
      .from('matches')
      .update({ state, status: 'active', state_version: 1, round_number: 1 })
      .eq('id', matchId)
      .is('state', null)
      .select('id');
    if (error) throw error;

    if (initialized && initialized.length > 0) {
      const { error: eventError } = await this.database.from('match_events').insert({
        match_id: matchId,
        type: 'match_started',
        state_version: 1,
        payload: { roundNumber: 1 },
        recipients: members.map((member) => member.playerId),
      });
      if (eventError) throw eventError;
    }
  }

  async getMatchView(matchId: string, viewerId: string): Promise<MatchView | null> {
    const { data: matchData, error: matchError } = await this.database
      .from('matches')
      .select('id,status,state,state_version,round_number')
      .eq('id', matchId)
      .single();
    if (matchError) {
      if (matchError.code === 'PGRST116') return null;
      throw matchError;
    }
    const match = matchData as MatchRow;
    const members = await this.loadMembers(matchId);
    if (!members.some((member) => member.playerId === viewerId)) throw new Error('FORBIDDEN');
    if (!match.state) return null;
    const { data: selectionsData, error: selectionsError } = await this.database
      .from('match_selections')
      .select('side,card_id')
      .eq('match_id', matchId)
      .eq('round_number', match.state.roundNumber);
    if (selectionsError) throw selectionsError;
    const selections = new Map((selectionsData as SelectionRow[]).map((selection) => [selection.side, selection.card_id]));
    return projectMatchView(matchId, match.state_version, match.state, members, viewerId, selections);
  }

  async selectCard(matchId: string, playerId: string, intent: SelectCardIntent): Promise<MatchView> {
    const { data, error } = await this.database.rpc('submit_match_selection', {
      p_match_id: matchId,
      p_player_id: playerId,
      p_card_id: intent.cardId,
      p_expected_state_version: intent.expectedStateVersion,
      p_idempotency_key: intent.idempotencyKey,
    });
    if (error) throw error;
    const submission = singleRpcResult<SubmitSelectionResult>(data);

    if (submission.ready_to_resolve) await this.resolveReadyRound(matchId, intent.expectedStateVersion);

    const view = await this.getMatchView(matchId, playerId);
    if (!view) throw new Error('Match is not ready');
    return view;
  }

  async recoverResolution(matchId: string): Promise<void> {
    const { data, error } = await this.database.from('matches').select('state_version').eq('id', matchId).single();
    if (error) throw error;
    await this.resolveReadyRound(matchId, Number(data.state_version));
  }

  private async resolveReadyRound(matchId: string, stateVersion: number): Promise<void> {
    const claim = await this.claimResolution(matchId, stateVersion);
    if (!claim) return;
    const nextState = resolveRound(
      claim.state,
      { playerId: 'playerA', cardId: claim.player_a_card_id },
      { playerId: 'playerB', cardId: claim.player_b_card_id },
    );
    const { error } = await this.database.rpc('complete_round_resolution', {
      p_match_id: matchId,
      p_expected_state_version: claim.state_version,
      p_round_number: claim.round_number,
      p_next_state: nextState,
    });
    if (error) throw error;
  }

  private async claimResolution(matchId: string, stateVersion: number): Promise<ResolutionClaim | null> {
    const { data, error } = await this.database.rpc('claim_round_resolution', {
      p_match_id: matchId,
      p_expected_state_version: stateVersion,
    });
    if (error) throw error;
    if (!data || (Array.isArray(data) && data.length === 0)) return null;
    return singleRpcResult<ResolutionClaim>(data);
  }

  private async loadMembers(matchId: string): Promise<[MatchMember, MatchMember]> {
    const { data, error } = await this.database
      .from('match_players')
      .select('player_id,nickname,side')
      .eq('match_id', matchId)
      .order('side');
    if (error) throw error;
    if (!data || data.length !== 2) throw new Error('Match does not have two members');
    return (data as MatchPlayerRow[]).map((member) => ({
      playerId: member.player_id,
      nickname: member.nickname,
      side: member.side,
    })) as [MatchMember, MatchMember];
  }
}
