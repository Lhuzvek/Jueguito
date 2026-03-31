import { z } from "zod";
import { playerClassIdSchema } from "../../playerClasses.js";
import { equippedSpellSlotsSchema } from "../../spellLoadout.js";

export const positionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

export type Position = z.infer<typeof positionSchema>;

export const headingSchema = z.number().int().min(0).max(3);
export type Heading = z.infer<typeof headingSchema>;

export const sessionConnectPayloadSchema = z.object({
  accessToken: z.string().min(1),
  clientBuild: z.string(),
});

export const sessionConnectedPayloadSchema = z.object({
  sessionId: z.string().uuid(),
  serverTime: z.string(),
  protocolVersion: z.literal(0),
  /** Current runtime class ids + names (for login / tooling). */
  playerClassCatalog: z
    .array(
      z.object({
        id: playerClassIdSchema,
        name: z.string(),
      }),
    )
    .optional(),
});

export const netPingPayloadSchema = z.object({
  clientTime: z.string(),
});

export const netPongPayloadSchema = z.object({
  serverTime: z.string(),
});

export const gameEnterPayloadSchema = z.object({
  characterId: z.string().min(1),
  /** Default warrior if omitted (older clients). */
  classId: playerClassIdSchema.optional(),
});

export const spawnSelfSchema = z.object({
  entityId: z.string(),
  position: positionSchema,
  heading: headingSchema,
  hp: z.number().int().nonnegative(),
  maxHp: z.number().int().positive(),
  mana: z.number().int().nonnegative(),
  maxMana: z.number().int().positive(),
  classId: playerClassIdSchema,
  className: z.string(),
  canUseRanged: z.boolean(),
  allowedSpellIds: z.array(z.string().min(1)),
  equippedSpellSlots: equippedSpellSlotsSchema,
});

export const spellLoadoutRequestPayloadSchema = z.object({
  slots: equippedSpellSlotsSchema,
});

export const spellLoadoutSyncPayloadSchema = z.object({
  allowedSpellIds: z.array(z.string().min(1)),
  equippedSpellSlots: equippedSpellSlotsSchema,
});

export const visiblePlayerSchema = z.object({
  entityId: z.string(),
  name: z.string(),
  position: positionSchema,
  heading: headingSchema,
  hp: z.number().int().nonnegative(),
  maxHp: z.number().int().positive(),
});

export type VisiblePlayer = z.infer<typeof visiblePlayerSchema>;

/** Static map hazards / persistent ground zones — hints for client overlay (Chebyshev radius). */
export const mapGroundZoneHintSchema = z.object({
  effectId: z.string(),
  centerX: z.number().int(),
  centerY: z.number().int(),
  radius: z.number().int().nonnegative(),
  category: z.enum(["damage", "control", "utility"]),
});

export type MapGroundZoneHint = z.infer<typeof mapGroundZoneHintSchema>;

export const gameSpawnPayloadSchema = z.object({
  tickRate: z.number().int().positive(),
  mapId: z.string(),
  mapWidth: z.number().int().positive(),
  mapHeight: z.number().int().positive(),
  /** Flat array of blocked tile coords: [x1,y1,x2,y2,...] */
  blockedTiles: z.array(z.number().int().nonnegative()),
  /** Persistent world ground zones on this map (may be empty). */
  mapGroundZones: z.array(mapGroundZoneHintSchema),
  self: spawnSelfSchema,
  snapshot: z.object({
    players: z.array(visiblePlayerSchema),
  }),
});

export const moveDirectionSchema = z.enum(["NORTH", "EAST", "SOUTH", "WEST"]);
export type MoveDirection = z.infer<typeof moveDirectionSchema>;

export const moveIntentPayloadSchema = z.object({
  sequence: z.number().int().nonnegative(),
  direction: moveDirectionSchema,
  intent: z.literal("WALK"),
});

export const statePositionReasonSchema = z.enum(["MOVE", "CORRECTION", "TELEPORT"]);

export const statePositionPayloadSchema = z.object({
  sequence: z.number().int().nonnegative(),
  entityId: z.string(),
  mapId: z.string(),
  position: positionSchema,
  heading: headingSchema,
  reason: statePositionReasonSchema,
});

export const entitySpawnPayloadSchema = z.object({
  entityId: z.string(),
  name: z.string(),
  mapId: z.string(),
  position: positionSchema,
  heading: headingSchema,
  hp: z.number().int().nonnegative(),
  maxHp: z.number().int().positive(),
});

export const entityDespawnPayloadSchema = z.object({
  entityId: z.string(),
  mapId: z.string(),
});

export const entityDeathPayloadSchema = z.object({
  entityId: z.string(),
  killerEntityId: z.string(),
});

export const entityRespawnPayloadSchema = z.object({
  entityId: z.string(),
  position: positionSchema,
  heading: headingSchema,
  hp: z.number().int().nonnegative(),
  maxHp: z.number().int().positive(),
});

export const stateHpPayloadSchema = z.object({
  entityId: z.string(),
  hp: z.number().int(),
  maxHp: z.number().int().positive(),
});

export const stateManaPayloadSchema = z.object({
  mana: z.number().int().nonnegative(),
  maxMana: z.number().int().positive(),
});

/** Self-only: class changed at runtime (admin assign or class definition update). */
export const stateClassPayloadSchema = z.object({
  entityId: z.string().uuid(),
  classId: playerClassIdSchema,
  className: z.string(),
  canUseRanged: z.boolean(),
});

export const chatSendPayloadSchema = z.object({
  text: z.string().min(1).max(200),
});

export const chatChannelSchema = z.enum(["map"]);

export const chatMessagePayloadSchema = z.object({
  channel: chatChannelSchema,
  entityId: z.string(),
  name: z.string(),
  mapId: z.string(),
  text: z.string(),
  timestamp: z.string(),
});

/* ── Combat ── */

/** Melee: no payload needed — server uses attacker heading + foot tile. */
export const meleeIntentPayloadSchema = z.object({});

/** Ranged: client specifies who was clicked. */
export const rangedIntentPayloadSchema = z.object({
  targetEntityId: z.string(),
});

export const combatHitPayloadSchema = z.object({
  kind: z.enum(["melee", "ranged", "spell"]),
  attackerEntityId: z.string(),
  targetEntityId: z.string(),
  damage: z.number().int().nonnegative(),
});

/* ── Spells ── */

export const spellCastPayloadSchema = z.object({
  spellId: z.string(),
  /** Required for entity-targeted spells. */
  targetEntityId: z.string().optional(),
  /** Required for ground-targeted spells (tile position). */
  targetPosition: positionSchema.optional(),
});

/** Hold-to-channel: client mirrors key state; server applies ticks on global 100ms slice. */
export const potionChannelPayloadSchema = z.object({
  healingHeld: z.boolean(),
  manaHeld: z.boolean(),
});

export const spellEffectPayloadSchema = z.object({
  casterEntityId: z.string(),
  spellId: z.string(),
  targetEntityId: z.string().optional(),
  /** For ground spells: center tile of the AoE. */
  targetPosition: positionSchema.optional(),
});

/** Temporary spell-spawned persistent zone — lifetime is server-authoritative. */
export const groundZoneSpawnPayloadSchema = z.object({
  instanceId: z.string().uuid(),
  effectId: z.string(),
  mapId: z.string(),
  center: positionSchema,
  /** Server epoch ms when the instance was created. */
  placedAt: z.number().int(),
  /** Server epoch ms when the zone stops (matches simulation removal). */
  expiresAt: z.number().int(),
  sourceEntityId: z.string().nullable().optional(),
});

export type GroundZoneSpawnPayload = z.infer<typeof groundZoneSpawnPayloadSchema>;

/* ── Status effects ── */

export const statusApplyPayloadSchema = z.object({
  entityId: z.string(),
  statusId: z.string(),
  durationMs: z.number().int().positive(),
});

export const statusRemovePayloadSchema = z.object({
  entityId: z.string(),
  statusId: z.string(),
});

/* ── Player stats (kill streak / XP) ── */

export const playerStatsPayloadSchema = z.object({
  entityId: z.string(),
  killStreak: z.number().int().nonnegative(),
  xpMultiplier: z.number().nonnegative(),
});

/* ── Errors ── */

export const errorGenericPayloadSchema = z.object({
  code: z.string(),
  message: z.string(),
  retryable: z.boolean(),
});

export const errorAuthCodeSchema = z.enum(["TOKEN_EXPIRED", "TOKEN_INVALID", "FORBIDDEN"]);

export const errorAuthPayloadSchema = z.object({
  code: errorAuthCodeSchema,
  message: z.string(),
});

export const errorProtocolPayloadSchema = z.object({
  code: z.string(),
  message: z.string(),
});
