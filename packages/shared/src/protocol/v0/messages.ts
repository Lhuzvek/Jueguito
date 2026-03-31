import { z } from "zod";
import { SCHEMA_VERSION } from "../constants.js";
import {
  adminBalanceRequestPayloadSchema,
  adminBalanceResponsePayloadSchema,
} from "../../adminBalance.js";
import {
  adminClassesRequestPayloadSchema,
  adminClassesResponsePayloadSchema,
} from "../../adminClasses.js";
import { adminDebugLogPayloadSchema } from "../../adminDebugLog.js";
import {
  adminSpellsRequestPayloadSchema,
  adminSpellsResponsePayloadSchema,
  spellCatalogSyncPayloadSchema,
} from "../../adminSpells.js";
import {
  combatHitPayloadSchema,
  meleeIntentPayloadSchema,
  rangedIntentPayloadSchema,
  chatMessagePayloadSchema,
  chatSendPayloadSchema,
  entityDeathPayloadSchema,
  entityDespawnPayloadSchema,
  entityRespawnPayloadSchema,
  entitySpawnPayloadSchema,
  errorAuthPayloadSchema,
  errorGenericPayloadSchema,
  errorProtocolPayloadSchema,
  gameEnterPayloadSchema,
  gameSpawnPayloadSchema,
  moveIntentPayloadSchema,
  netPingPayloadSchema,
  netPongPayloadSchema,
  playerStatsPayloadSchema,
  sessionConnectedPayloadSchema,
  sessionConnectPayloadSchema,
  spellCastPayloadSchema,
  spellLoadoutRequestPayloadSchema,
  spellLoadoutSyncPayloadSchema,
  potionChannelPayloadSchema,
  spellEffectPayloadSchema,
  groundZoneSpawnPayloadSchema,
  stateHpPayloadSchema,
  stateManaPayloadSchema,
  stateClassPayloadSchema,
  statePositionPayloadSchema,
  statusApplyPayloadSchema,
  statusRemovePayloadSchema,
} from "./payloads.js";

const v = SCHEMA_VERSION;

export const sessionConnectMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("session.connect"),
  correlationId: z.string().uuid(),
  payload: sessionConnectPayloadSchema,
});

export const sessionConnectedMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("session.connected"),
  correlationId: z.string().uuid().optional(),
  payload: sessionConnectedPayloadSchema,
});

export const netPingMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("net.ping"),
  correlationId: z.string().uuid(),
  payload: netPingPayloadSchema,
});

export const netPongMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("net.pong"),
  correlationId: z.string().uuid(),
  payload: netPongPayloadSchema,
});

export const gameEnterMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("game.enter"),
  correlationId: z.string().uuid(),
  payload: gameEnterPayloadSchema,
});

export const gameSpawnMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("game.spawn"),
  correlationId: z.string().uuid().optional(),
  payload: gameSpawnPayloadSchema,
});

export const moveIntentMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("move.intent"),
  correlationId: z.string().uuid(),
  payload: moveIntentPayloadSchema,
});

export const statePositionMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("state.position"),
  correlationId: z.string().uuid().optional(),
  payload: statePositionPayloadSchema,
});

export const entitySpawnMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("entity.spawn"),
  payload: entitySpawnPayloadSchema,
});

export const entityDespawnMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("entity.despawn"),
  payload: entityDespawnPayloadSchema,
});

export const entityDeathMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("entity.death"),
  payload: entityDeathPayloadSchema,
});

export const entityRespawnMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("entity.respawn"),
  payload: entityRespawnPayloadSchema,
});

export const stateHpMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("state.hp"),
  payload: stateHpPayloadSchema,
});

export const stateManaMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("state.mana"),
  payload: stateManaPayloadSchema,
});

export const chatSendMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("chat.send"),
  correlationId: z.string().uuid(),
  payload: chatSendPayloadSchema,
});

export const chatMessageMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("chat.message"),
  payload: chatMessagePayloadSchema,
});

export const meleeIntentMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("melee.intent"),
  correlationId: z.string().uuid(),
  payload: meleeIntentPayloadSchema,
});

export const rangedIntentMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("ranged.intent"),
  correlationId: z.string().uuid(),
  payload: rangedIntentPayloadSchema,
});

export const combatHitMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("combat.hit"),
  payload: combatHitPayloadSchema,
});

export const spellCastMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("spell.cast"),
  correlationId: z.string().uuid(),
  payload: spellCastPayloadSchema,
});

export const spellLoadoutRequestMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("spell.loadout.request"),
  correlationId: z.string().uuid(),
  payload: spellLoadoutRequestPayloadSchema,
});

export const spellLoadoutSyncMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("spell.loadout.sync"),
  correlationId: z.string().uuid().optional(),
  payload: spellLoadoutSyncPayloadSchema,
});

export const potionChannelMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("potion.channel"),
  correlationId: z.string().uuid(),
  payload: potionChannelPayloadSchema,
});

export const adminBalanceRequestMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.balance.request"),
  correlationId: z.string().uuid(),
  payload: adminBalanceRequestPayloadSchema,
});

export const adminBalanceResponseMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.balance.response"),
  correlationId: z.string().uuid().optional(),
  payload: adminBalanceResponsePayloadSchema,
});

export const adminClassesRequestMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.classes.request"),
  correlationId: z.string().uuid(),
  payload: adminClassesRequestPayloadSchema,
});

export const adminClassesResponseMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.classes.response"),
  correlationId: z.string().uuid().optional(),
  payload: adminClassesResponsePayloadSchema,
});

export const adminSpellsRequestMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.spells.request"),
  correlationId: z.string().uuid(),
  payload: adminSpellsRequestPayloadSchema,
});

export const adminSpellsResponseMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.spells.response"),
  correlationId: z.string().uuid().optional(),
  payload: adminSpellsResponsePayloadSchema,
});

export const spellCatalogSyncMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("spell.catalog.sync"),
  correlationId: z.string().uuid().optional(),
  payload: spellCatalogSyncPayloadSchema,
});

export const adminDebugLogMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("admin.debug.log"),
  payload: adminDebugLogPayloadSchema,
});

export const stateClassMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("state.class"),
  correlationId: z.string().uuid().optional(),
  payload: stateClassPayloadSchema,
});

export const spellEffectMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("spell.effect"),
  payload: spellEffectPayloadSchema,
});

export const groundZoneSpawnMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("ground.zone.spawn"),
  payload: groundZoneSpawnPayloadSchema,
});

export const statusApplyMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("status.apply"),
  payload: statusApplyPayloadSchema,
});

export const statusRemoveMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("status.remove"),
  payload: statusRemovePayloadSchema,
});

export const playerStatsMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("player.stats"),
  payload: playerStatsPayloadSchema,
});

export const errorGenericMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("error.generic"),
  correlationId: z.string().uuid().optional(),
  payload: errorGenericPayloadSchema,
});

export const errorAuthMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("error.auth"),
  correlationId: z.string().uuid().optional(),
  payload: errorAuthPayloadSchema,
});

export const errorProtocolMessageSchema = z.object({
  schemaVersion: z.literal(v),
  type: z.literal("error.protocol"),
  correlationId: z.string().uuid().optional(),
  payload: errorProtocolPayloadSchema,
});

/** Mensajes que el cliente envía al servidor */
export const clientToServerMessageSchema = z.discriminatedUnion("type", [
  sessionConnectMessageSchema,
  netPingMessageSchema,
  gameEnterMessageSchema,
  moveIntentMessageSchema,
  chatSendMessageSchema,
  meleeIntentMessageSchema,
  rangedIntentMessageSchema,
  spellCastMessageSchema,
  spellLoadoutRequestMessageSchema,
  potionChannelMessageSchema,
  adminBalanceRequestMessageSchema,
  adminClassesRequestMessageSchema,
  adminSpellsRequestMessageSchema,
]);

/** Mensajes que el servidor envía al cliente */
export const serverToClientMessageSchema = z.discriminatedUnion("type", [
  sessionConnectedMessageSchema,
  netPongMessageSchema,
  gameSpawnMessageSchema,
  statePositionMessageSchema,
  stateHpMessageSchema,
  stateManaMessageSchema,
  stateClassMessageSchema,
  spellLoadoutSyncMessageSchema,
  entitySpawnMessageSchema,
  entityDespawnMessageSchema,
  entityDeathMessageSchema,
  entityRespawnMessageSchema,
  chatMessageMessageSchema,
  combatHitMessageSchema,
  spellEffectMessageSchema,
  groundZoneSpawnMessageSchema,
  statusApplyMessageSchema,
  statusRemoveMessageSchema,
  playerStatsMessageSchema,
  errorGenericMessageSchema,
  errorAuthMessageSchema,
  errorProtocolMessageSchema,
  adminBalanceResponseMessageSchema,
  adminClassesResponseMessageSchema,
  adminSpellsResponseMessageSchema,
  spellCatalogSyncMessageSchema,
  adminDebugLogMessageSchema,
]);

export type ClientToServerMessage = z.infer<typeof clientToServerMessageSchema>;
export type ServerToClientMessage = z.infer<typeof serverToClientMessageSchema>;
