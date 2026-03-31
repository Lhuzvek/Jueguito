/**
 * Centralized status-effect manager.
 *
 * Effects are stored with an `expiresAt` timestamp — no per-effect
 * setTimeout. A single periodic tick sweeps all entities and broadcasts
 * removal messages for expired effects. This scales to thousands of
 * concurrent effects without timer overhead.
 *
 * `hasEffect()` checks expiresAt on read for instant accuracy, so
 * gameplay decisions never lag behind the tick interval.
 */
import type { Logger } from "pino";
import {
  activeStatusesBlockTileMovement,
  getEffectiveMoveStepMs,
  SCHEMA_VERSION,
  STATUS_EFFECTS,
  type ServerToClientMessage,
  type StatusEffectId,
} from "@ao-web/shared";
import { getChannelTickMs } from "../runtimeBalance.js";
import { broadcastAdminDebugLog } from "../ws/adminDebugBroadcast.js";
import { broadcastToMap } from "./world.js";
import { runPotionChannelTick } from "./potionChannelRegistry.js";

/* ══════════════════════════════════════════════════════════════════════
 *  Active effect structure
 * ══════════════════════════════════════════════════════════════════════ */

export interface ActiveEffect {
  statusId: StatusEffectId;
  type: "buff" | "debuff";
  expiresAt: number;
  /** Entity that applied this effect (null = system-applied). */
  sourceEntityId: string | null;
  /** Map the target was on when the effect was applied (for broadcast). */
  mapId: string;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Storage — entityId → statusId → ActiveEffect
 * ══════════════════════════════════════════════════════════════════════ */

const effectsByEntity = new Map<string, Map<string, ActiveEffect>>();

function getEffectMap(entityId: string): Map<string, ActiveEffect> {
  let m = effectsByEntity.get(entityId);
  if (!m) {
    m = new Map();
    effectsByEntity.set(entityId, m);
  }
  return m;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Public helpers
 * ══════════════════════════════════════════════════════════════════════ */

/** Apply (or refresh) a status effect on an entity. */
export function applyEffect(
  entityId: string,
  statusId: StatusEffectId,
  mapId: string,
  log: Logger,
  sourceEntityId?: string,
  overrideDurationMs?: number,
  options?: { adminSilent?: boolean },
): void {
  const def = STATUS_EFFECTS[statusId];
  if (!def) return;

  const durationMs = overrideDurationMs ?? def.durationMs;

  const effects = getEffectMap(entityId);
  effects.set(statusId, {
    statusId,
    type: def.type,
    expiresAt: Date.now() + durationMs,
    sourceEntityId: sourceEntityId ?? null,
    mapId,
  });

  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "status.apply",
    payload: { entityId, statusId, durationMs },
  };
  broadcastToMap(mapId, msg, log);
  log.info({ entityId, statusId, durationMs }, "status effect applied");

  if (!options?.adminSilent) {
    broadcastAdminDebugLog(
      "status",
      `Status aplicado: ${statusId}`,
      `entity ${entityId.slice(0, 8)}… · ${durationMs}ms`,
    );
  }
}

/**
 * Immediately remove a specific effect and broadcast removal.
 * Used by explicit removal (e.g. REMO cleanse).
 */
export function removeEffect(
  entityId: string,
  statusId: string,
  mapId: string,
  log: Logger,
): void {
  const effects = effectsByEntity.get(entityId);
  if (!effects) return;
  if (!effects.delete(statusId)) return;
  if (effects.size === 0) effectsByEntity.delete(entityId);

  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "status.remove",
    payload: { entityId, statusId },
  };
  broadcastToMap(mapId, msg, log);
  log.info({ entityId, statusId }, "status effect removed");

  broadcastAdminDebugLog(
    "status",
    `Status removido: ${statusId}`,
    `entity ${entityId.slice(0, 8)}…`,
  );
}

/** Remove all debuffs from an entity (used by REMO). */
export function cleansDebuffs(
  entityId: string,
  mapId: string,
  log: Logger,
): void {
  const effects = effectsByEntity.get(entityId);
  if (!effects || effects.size === 0) return;

  const toRemove: string[] = [];
  for (const [sid, eff] of effects) {
    if (eff.type === "debuff") toRemove.push(sid);
  }
  for (const sid of toRemove) {
    removeEffect(entityId, sid, mapId, log);
  }
}

/**
 * O(1) check whether an entity has an active (non-expired) effect.
 * Always checks expiresAt so the result is frame-accurate even
 * between cleanup ticks.
 */
export function hasEffect(entityId: string, statusId: string): boolean {
  const eff = effectsByEntity.get(entityId)?.get(statusId);
  if (!eff) return false;
  return Date.now() < eff.expiresAt;
}

/** Silently drop all effects for an entity (disconnect / death). */
export function clearAllEffects(entityId: string): void {
  effectsByEntity.delete(entityId);
}

/** Authoritative tile-step duration from active status modifiers (data-driven). */
export function getEntityEffectiveMoveStepMs(entityId: string): number {
  return getEffectiveMoveStepMs(new Set(getActiveStatusIds(entityId)));
}

/** True if any active status has `modifiers.blocksTileMovement` in the registry. */
export function isEntityTileMovementBlockedByStatus(entityId: string): boolean {
  return activeStatusesBlockTileMovement(new Set(getActiveStatusIds(entityId)));
}

/** Get active (non-expired) status IDs for an entity (for snapshot). */
export function getActiveStatusIds(entityId: string): string[] {
  const effects = effectsByEntity.get(entityId);
  if (!effects) return [];
  const now = Date.now();
  const active: string[] = [];
  for (const [sid, eff] of effects) {
    if (now < eff.expiresAt) active.push(sid);
  }
  return active;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Centralized cleanup tick
 *
 *  A single setInterval sweeps all entities, removes expired effects,
 *  and broadcasts `status.remove` for each. Call startEffectTick()
 *  once at server startup and stopEffectTick() on shutdown.
 * ══════════════════════════════════════════════════════════════════════ */

/** Current effect/channel tick interval (mirrors {@link getChannelTickMs}). */
export function getEffectTickMs(): number {
  return getChannelTickMs();
}

let tickHandle: ReturnType<typeof setInterval> | null = null;
let tickLogger: Logger | null = null;

function scheduleEffectInterval(): void {
  if (!tickLogger) return;
  if (tickHandle) clearInterval(tickHandle);
  tickHandle = setInterval(effectTick, getChannelTickMs());
  tickHandle.unref?.();
}

export function startEffectTick(log: Logger): void {
  if (tickHandle) return;
  tickLogger = log;
  scheduleEffectInterval();
}

/** Reschedule after admin changes `channelTickMs` (server still running). */
export function restartEffectTickFromRuntime(): void {
  scheduleEffectInterval();
}

export function stopEffectTick(): void {
  if (tickHandle) {
    clearInterval(tickHandle);
    tickHandle = null;
  }
  tickLogger = null;
}

function effectTick(): void {
  const now = Date.now();
  const log = tickLogger;

  for (const [entityId, effects] of effectsByEntity) {
    let expired: string[] | null = null;
    for (const [sid, eff] of effects) {
      if (now >= eff.expiresAt) {
        (expired ??= []).push(sid);
      }
    }
    if (!expired) continue;

    for (const sid of expired) {
      const eff = effects.get(sid)!;
      effects.delete(sid);

      if (log) {
        const msg: ServerToClientMessage = {
          schemaVersion: SCHEMA_VERSION,
          type: "status.remove",
          payload: { entityId, statusId: sid },
        };
        broadcastToMap(eff.mapId, msg, log);
        log.info({ entityId, statusId: sid }, "status effect expired");
        broadcastAdminDebugLog(
          "status",
          `Status expiró: ${sid}`,
          `entity ${entityId.slice(0, 8)}…`,
        );
      }
    }

    if (effects.size === 0) effectsByEntity.delete(entityId);
  }

  runPotionChannelTick(now);
}
