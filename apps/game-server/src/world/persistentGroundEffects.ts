/**
 * Runtime for persistent ground zones (map hazards, future lingering spells).
 * Resolution is per map tick, per player, per category — see @ao-web/shared groundEffects.
 */
import type { Logger } from "pino";
import { randomUUID } from "node:crypto";
import {
  compareGroundInstancesForResolution,
  getGroundEffectDef,
  type GroundEffectCategory,
  type GroundEffectDef,
} from "@ao-web/shared";
import { getChannelTickMs } from "../runtimeBalance.js";
import { broadcastAdminDebugLog } from "../ws/adminDebugBroadcast.js";
import { applyEffect } from "./statusEffects.js";
import { applyDamage } from "./playerDamage.js";
import { getPlayersInMap, type PlayerEntry } from "./world.js";

export interface GroundZoneInstance {
  instanceId: string;
  mapId: string;
  effectId: string;
  center: { x: number; y: number };
  placedAt: number;
  expiresAt: number;
  sourceEntityId: string | null;
  /** Overrides def.magnitude for tie-break and display; optional. */
  magnitudeOverride?: number;
}

const instances: GroundZoneInstance[] = [];

let tickHandle: ReturnType<typeof setInterval> | null = null;
let tickLogger: Logger | null = null;

export function spawnPersistentGroundEffect(params: {
  mapId: string;
  effectId: string;
  center: { x: number; y: number };
  sourceEntityId?: string | null;
  magnitudeOverride?: number;
  /** Defaults to Date.now(). */
  placedAt?: number;
  /**
   * Map-owned zones: never expire while the server process holds the map.
   * Spell/hazard instances use def.zoneDurationMs when false/omitted.
   */
  permanent?: boolean;
}): GroundZoneInstance | undefined {
  const def = getGroundEffectDef(params.effectId);
  if (!def) return undefined;

  const placedAt = params.placedAt ?? Date.now();
  const expiresAt = params.permanent
    ? Number.MAX_SAFE_INTEGER
    : placedAt + def.zoneDurationMs;
  const inst: GroundZoneInstance = {
    instanceId: randomUUID(),
    mapId: params.mapId,
    effectId: params.effectId,
    center: { ...params.center },
    placedAt,
    expiresAt,
    sourceEntityId: params.sourceEntityId ?? null,
    magnitudeOverride: params.magnitudeOverride,
  };
  instances.push(inst);
  return inst;
}

/** Spell / timed zones; map-permanent hazards use `expiresAt === Number.MAX_SAFE_INTEGER`. */
export function isTemporaryGroundInstance(inst: GroundZoneInstance): boolean {
  return inst.expiresAt < Number.MAX_SAFE_INTEGER;
}

export function clearAllGroundEffectsForTesting(): void {
  instances.length = 0;
}

function scheduleGroundInterval(): void {
  if (!tickLogger) return;
  if (tickHandle) clearInterval(tickHandle);
  tickHandle = setInterval(() => {
    tickPersistentGroundEffects(Date.now(), tickLogger!);
  }, getChannelTickMs());
  tickHandle.unref?.();
}

export function startGroundEffectTick(log: Logger): void {
  if (tickHandle) return;
  tickLogger = log;
  scheduleGroundInterval();
}

export function restartGroundEffectTickFromRuntime(): void {
  scheduleGroundInterval();
}

export function stopGroundEffectTick(): void {
  if (tickHandle) {
    clearInterval(tickHandle);
    tickHandle = null;
  }
  tickLogger = null;
}

function chebyshevInZone(
  tile: { x: number; y: number },
  center: { x: number; y: number },
  radius: number,
): boolean {
  const dx = Math.abs(tile.x - center.x);
  const dy = Math.abs(tile.y - center.y);
  return Math.max(dx, dy) <= radius;
}

function instanceSortKey(inst: GroundZoneInstance, def: GroundEffectDef) {
  return {
    priority: def.priority,
    magnitude: inst.magnitudeOverride ?? def.magnitude,
    placedAt: inst.placedAt,
  };
}

function overlappingInstancesForPlayer(
  player: PlayerEntry,
  mapInstances: GroundZoneInstance[],
): GroundZoneInstance[] {
  const out: GroundZoneInstance[] = [];
  for (const inst of mapInstances) {
    const def = getGroundEffectDef(inst.effectId);
    if (!def) continue;
    if (chebyshevInZone(player.position, inst.center, def.radius)) {
      out.push(inst);
    }
  }
  return out;
}

const CATEGORY_TICK_ORDER: GroundEffectCategory[] = ["damage", "control", "utility"];

function groupByCategory(
  list: GroundZoneInstance[],
): Map<GroundEffectCategory, GroundZoneInstance[]> {
  const m = new Map<GroundEffectCategory, GroundZoneInstance[]>();
  for (const inst of list) {
    const def = getGroundEffectDef(inst.effectId);
    if (!def) continue;
    const arr = m.get(def.category);
    if (arr) arr.push(inst);
    else m.set(def.category, [inst]);
  }
  return m;
}

function categoriesInTickOrder(cats: Iterable<GroundEffectCategory>): GroundEffectCategory[] {
  return Array.from(cats).sort(
    (a, b) => CATEGORY_TICK_ORDER.indexOf(a) - CATEGORY_TICK_ORDER.indexOf(b),
  );
}

function resolveDamageForTick(def: GroundEffectDef, categoryInstances: GroundZoneInstance[]): number {
  if (def.stackRule === "stack") {
    let sum = 0;
    for (const inst of categoryInstances) {
      const d = getGroundEffectDef(inst.effectId);
      if (d) sum += d.damagePerTick ?? 0;
    }
    return sum;
  }
  return def.damagePerTick ?? 0;
}

export function tickPersistentGroundEffects(now: number, log: Logger): void {
  for (let i = instances.length - 1; i >= 0; i--) {
    const inst = instances[i]!;
    if (inst.expiresAt <= now) {
      if (isTemporaryGroundInstance(inst)) {
        broadcastAdminDebugLog(
          "ground",
          `Zona temporal expiró: ${inst.effectId}`,
          `map ${inst.mapId} @ (${inst.center.x},${inst.center.y})`,
        );
      }
      instances.splice(i, 1);
    }
  }

  const byMap = new Map<string, GroundZoneInstance[]>();
  for (const inst of instances) {
    let arr = byMap.get(inst.mapId);
    if (!arr) {
      arr = [];
      byMap.set(inst.mapId, arr);
    }
    arr.push(inst);
  }

  for (const [mapId, mapInstances] of byMap) {
    const players = getPlayersInMap(mapId);
    for (const player of players) {
      if (player.isDead) continue;

      const overlapping = overlappingInstancesForPlayer(player, mapInstances);
      if (overlapping.length === 0) continue;

      const byCat = groupByCategory(overlapping);

      for (const cat of categoriesInTickOrder(byCat.keys())) {
        const catInstances = byCat.get(cat);
        if (!catInstances?.length) continue;
        catInstances.sort((a, b) => {
          const da = getGroundEffectDef(a.effectId);
          const db = getGroundEffectDef(b.effectId);
          if (!da || !db) return 0;
          return compareGroundInstancesForResolution(
            instanceSortKey(a, da),
            instanceSortKey(b, db),
          );
        });

        const winner = catInstances[0];
        if (!winner) continue;

        const winDef = getGroundEffectDef(winner.effectId);
        if (!winDef) continue;

        const killerId = winner.sourceEntityId ?? winner.instanceId;

        const dmg = resolveDamageForTick(winDef, catInstances);
        if (dmg > 0) {
          applyDamage(player, dmg, killerId, mapId, log);
          if (player.isDead) break;
        }

        if (winDef.appliesStatus && winDef.statusTickDurationMs != null) {
          applyEffect(
            player.entityId,
            winDef.appliesStatus,
            mapId,
            log,
            winner.sourceEntityId ?? undefined,
            winDef.statusTickDurationMs,
            { adminSilent: true },
          );
        }
      }
    }
  }
}
