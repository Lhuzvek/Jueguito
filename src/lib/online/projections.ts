import type { MatchState } from '@/lib/game/types';
import type { MatchView, PlayerId, PlayerSide, PublicPlayerView } from './contracts';

export interface MatchMember {
  playerId: PlayerId;
  nickname: string;
  side: PlayerSide;
}

export function projectMatchView(
  matchId: string,
  stateVersion: number,
  state: MatchState,
  members: [MatchMember, MatchMember],
  viewerId: PlayerId,
  selections: ReadonlyMap<PlayerSide, string>,
): MatchView {
  const viewer = members.find((member) => member.playerId === viewerId);
  if (!viewer) throw new Error('Player does not belong to match');

  const players = members
    .map((member): PublicPlayerView => {
      const player = state.players[member.side];
      return {
        playerId: member.playerId,
        side: member.side,
        nickname: member.nickname,
        hp: player.hp,
        handCount: player.hand.length,
        deckCount: player.deck.length,
        discardCount: player.discarded.length,
        hasSelected: selections.has(member.side),
      };
    })
    .sort((left, right) => left.side.localeCompare(right.side)) as [PublicPlayerView, PublicPlayerView];

  const winner = state.winner ? members.find((member) => member.side === state.winner)?.playerId ?? null : null;
  const ownState = state.players[viewer.side];

  return {
    public: {
      matchId,
      stateVersion,
      roundNumber: state.roundNumber,
      roundState: state.isFinished ? 'finished' : 'waiting_for_selections',
      players,
      history: state.history,
      lastRound: state.lastRound ?? null,
      winnerPlayerId: winner,
    },
    private: {
      playerId: viewer.playerId,
      side: viewer.side,
      hand: [...ownState.hand],
      selectedCardId: selections.get(viewer.side) ?? null,
      availableActions: state.isFinished || selections.has(viewer.side) ? [] : ['select_card'],
    },
  };
}
