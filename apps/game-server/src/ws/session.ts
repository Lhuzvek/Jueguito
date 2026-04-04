import type { WebSocket } from "ws";
import type { AccountRole } from "../persistence/authDb.js";

export type ConnectionPhase = "await_connect" | "authenticated" | "in_game";

export interface GameConnectionState {
  phase: ConnectionPhase;
  sessionId: string | null;
  accountId: string | null;
  accountRole: AccountRole | null;
  characterId: string | null;
  entityId: string | null;
  mapId: string | null;
  position: { x: number; y: number } | null;
  heading: number;
  lastProcessedSequence: number;
  /** Step-based movement */
  isMoving: boolean;
  moveTimer: ReturnType<typeof setTimeout> | null;
  desiredDirection: "NORTH" | "EAST" | "SOUTH" | "WEST" | null;
  lastBufferedSequence: number;
  connectTimeout: ReturnType<typeof setTimeout> | null;
  lastMeleeAt: number;
  lastRangedAt: number;
  /** Vitals (hp/mana) live only on `PlayerEntry` — resolve via getPlayerById(mapId, entityId). */
  isDead: boolean;
  respawnTimer: ReturnType<typeof setTimeout> | null;
  /** Hold Space / V — server applies ticks on global 100ms slice when not locked. */
  channelHealingHeld: boolean;
  channelManaHeld: boolean;
  /** Epoch ms: until then, channel HP/mana ticks are suppressed (melee/spell). */
  potionGlobalLockUntil: number;
  /** Kill streak */
  killStreak: number;
}

export function createInitialState(): GameConnectionState {
  return {
    phase: "await_connect",
    sessionId: null,
    accountId: null,
    accountRole: null,
    characterId: null,
    entityId: null,
    mapId: null,
    position: null,
    heading: 0,
    lastProcessedSequence: -1,
    isMoving: false,
    moveTimer: null,
    desiredDirection: null,
    lastBufferedSequence: -1,
    connectTimeout: null,
    lastMeleeAt: 0,
    lastRangedAt: 0,
    isDead: false,
    respawnTimer: null,
    channelHealingHeld: false,
    channelManaHeld: false,
    potionGlobalLockUntil: 0,
    killStreak: 0,
  };
}

const stateBySocket = new WeakMap<WebSocket, GameConnectionState>();

export function getState(ws: WebSocket): GameConnectionState {
  let s = stateBySocket.get(ws);
  if (!s) {
    s = createInitialState();
    stateBySocket.set(ws, s);
  }
  return s;
}

export function clearConnectTimeout(state: GameConnectionState): void {
  if (state.connectTimeout) {
    clearTimeout(state.connectTimeout);
    state.connectTimeout = null;
  }
}

export function clearMoveTimer(state: GameConnectionState): void {
  if (state.moveTimer) {
    clearTimeout(state.moveTimer);
    state.moveTimer = null;
  }
  state.isMoving = false;
  state.desiredDirection = null;
  state.lastBufferedSequence = -1;
}

export function clearRespawnTimer(state: GameConnectionState): void {
  if (state.respawnTimer) {
    clearTimeout(state.respawnTimer);
    state.respawnTimer = null;
  }
}
