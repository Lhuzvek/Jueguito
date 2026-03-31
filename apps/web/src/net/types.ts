import type { MapGroundZoneHint, PlayerClassId } from "@ao-web/shared";

export type ConnState = "idle" | "connecting" | "authenticated" | "in_game" | "closed" | "error";

export interface ChatBubble {
  text: string;
  expiresAt: number;
}

export interface GameEntity {
  entityId: string;
  name: string;
  position: { x: number; y: number };
  heading: number;
  isSelf: boolean;
  hp: number;
  maxHp: number;
  isDead: boolean;
  chatBubble?: ChatBubble;
  /** Transient bump event set on blocked-move CORRECTION. */
  bump?: { heading: number; time: number };
  /** Transient hit event set when this entity is struck. */
  hit?: { time: number; damage: number; kind: "melee" | "ranged" | "spell" };
  /** Active status effect IDs. */
  statusEffects: Set<string>;
  /** Kill streak for scoreboard. */
  killStreak: number;
  /** Current XP multiplier. */
  xpMultiplier: number;
}

export interface GameSessionInfo {
  sessionId: string;
  characterId: string;
  selfEntityId: string;
  mapId: string;
  mapWidth: number;
  mapHeight: number;
  blockedTiles: Set<string>;
  mapGroundZones: MapGroundZoneHint[];
  classId: PlayerClassId;
  className: string;
  canUseRanged: boolean;
}
