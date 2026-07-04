import { MAX_HAND_SIZE } from './constants';
import type { MatchState, PlayerState, RoundResolution } from './types';
import { drawCard } from './utils';

export function applyDrawEffect(player: PlayerState): PlayerState {
  if (player.hand.length >= MAX_HAND_SIZE) {
    return player;
  }

  return drawCard(player);
}

export function applyEndOfRoundDraw(player: PlayerState): PlayerState {
  return drawCard(player);
}

export function applyPostRoundEffects(match: MatchState, resolution: RoundResolution): MatchState {
  const players = { ...match.players };

  if (resolution.playerAEffect === 'Draw1') {
    const playerAAfterDraw = applyDrawEffect(players.playerA);
    resolution.playerADrewCard = playerAAfterDraw.hand.length > players.playerA.hand.length;
    players.playerA = playerAAfterDraw;
  }

  if (resolution.playerBEffect === 'Draw1') {
    const playerBAfterDraw = applyDrawEffect(players.playerB);
    resolution.playerBDrewCard = playerBAfterDraw.hand.length > players.playerB.hand.length;
    players.playerB = playerBAfterDraw;
  }

  return { ...match, players };
}
