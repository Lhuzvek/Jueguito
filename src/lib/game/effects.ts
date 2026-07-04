import { MAX_HAND_SIZE } from './constants';
import type { MatchState, PlayerState, RoundResolution } from './types';
import { drawCard } from './utils';

export function applyDrawEffect(player: PlayerState): PlayerState {
  if (player.hand.length >= MAX_HAND_SIZE) {
    return player;
  }

  return drawCard(player);
}

export function applyPostRoundEffects(match: MatchState, resolution: RoundResolution): MatchState {
  const players = { ...match.players };

  if (resolution.playerAEffect === 'Draw1') {
    players.playerA = applyDrawEffect(players.playerA);
    resolution.playerADrewCard = true;
  }

  if (resolution.playerBEffect === 'Draw1') {
    players.playerB = applyDrawEffect(players.playerB);
    resolution.playerBDrewCard = true;
  }

  return { ...match, players };
}
