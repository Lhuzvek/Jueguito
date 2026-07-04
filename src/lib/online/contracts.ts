import type { RoundResolution } from '@/lib/game/types';

export type MatchId = string;
export type PlayerId = string;
export type PlayerSide = 'playerA' | 'playerB';
export type OnlineRoundState = 'waiting_for_selections' | 'finished';

export interface PublicPlayerView {
  playerId: PlayerId;
  side: PlayerSide;
  nickname: string;
  hp: number;
  handCount: number;
  deckCount: number;
  discardCount: number;
  hasSelected: boolean;
}

export interface PublicMatchView {
  matchId: MatchId;
  stateVersion: number;
  roundNumber: number;
  roundState: OnlineRoundState;
  players: [PublicPlayerView, PublicPlayerView];
  history: RoundResolution[];
  lastRound: RoundResolution | null;
  winnerPlayerId: PlayerId | null;
}

export interface PrivatePlayerView {
  playerId: PlayerId;
  side: PlayerSide;
  hand: string[];
  selectedCardId: string | null;
  availableActions: Array<'select_card'>;
}

export interface MatchView {
  public: PublicMatchView;
  private: PrivatePlayerView;
}

export interface QuickplayResult {
  status: 'waiting' | 'matched';
  matchId: MatchId | null;
}

export interface SelectCardIntent {
  cardId: string;
  expectedStateVersion: number;
  idempotencyKey: string;
}

export type QuickplayRealtimeEvent = 'match_ready' | 'round_resolved' | 'match_finished';
