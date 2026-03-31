/**
 * Server-side spell executor.
 *
 * Reads SpellDef from the shared registry. Validates cooldown, range,
 * target validity, then applies effects. Fully data-driven — adding
 * a new spell only requires a new entry in SPELL_REGISTRY + extending
 * the effect-application switch if it introduces a new mechanic.
 */
import type { Logger } from "pino";
import type { ServerToClientMessage } from "@ao-web/shared";
import { getGroundEffectDef, SCHEMA_VERSION, type SpellDef } from "@ao-web/shared";
import { spellDamageWithClassBonus } from "../classScaling.js";
import type { GameConnectionState } from "../ws/session.js";
import { getSpellDefForExecution } from "../runtimeBalance.js";
import { getPlayerById, getPlayersInMap, broadcastToMap, type PlayerEntry } from "./world.js";
import { applyEffect, cleansDebuffs } from "./statusEffects.js";
import { isTemporaryGroundInstance, spawnPersistentGroundEffect } from "./persistentGroundEffects.js";
import { broadcastAdminDebugLog } from "../ws/adminDebugBroadcast.js";

/** Per-entity, per-spell cooldown tracking: entityId → spellId → lastUsedAt */
const spellCooldowns = new Map<string, Map<string, number>>();

function getCooldownMap(entityId: string): Map<string, number> {
  let m = spellCooldowns.get(entityId);
  if (!m) {
    m = new Map();
    spellCooldowns.set(entityId, m);
  }
  return m;
}

export function clearSpellCooldowns(entityId: string): void {
  spellCooldowns.delete(entityId);
}

function withSpellDamageBonus(caster: PlayerEntry, base: number | undefined): number | undefined {
  if (base === undefined) return undefined;
  return spellDamageWithClassBonus(caster.classId, base);
}

export interface CastResult {
  ok: boolean;
  reason?: string;
  /** If the spell deals direct damage to a single target. */
  damageTarget?: { entityId: string; damage: number };
  /** If the spell deals damage to multiple targets (AoE). */
  damageTargets?: { entityId: string; damage: number }[];
  /** Mana consumed by this cast (> 0 means handler should send `state.mana` from `PlayerEntry`). */
  manaCost?: number;
}

export function tryCastSpell(
  state: GameConnectionState,
  spellId: string,
  targetEntityId: string | undefined,
  log: Logger,
  targetPosition?: { x: number; y: number },
): CastResult {
  if (!state.entityId || !state.mapId || !state.position) {
    return { ok: false, reason: "NOT_IN_GAME" };
  }
  if (state.isDead) return { ok: false, reason: "DEAD" };

  const caster = getPlayerById(state.mapId, state.entityId);
  if (!caster || caster.isDead) return { ok: false, reason: "NOT_IN_GAME" };

  const def: SpellDef | undefined = getSpellDefForExecution(spellId);
  if (!def) return { ok: false, reason: "UNKNOWN_SPELL" };

  const now = Date.now();
  const cdMap = getCooldownMap(state.entityId);
  const lastUsed = cdMap.get(spellId) ?? 0;
  if (now - lastUsed < def.cooldownMs) return { ok: false, reason: "ON_COOLDOWN" };

  const cost = def.manaCost ?? 0;
  if (cost > 0 && caster.mana < cost) return { ok: false, reason: "NOT_ENOUGH_MANA" };

  if (def.targetType === "enemy") {
    if (!targetEntityId || targetEntityId === state.entityId) {
      return { ok: false, reason: "INVALID_TARGET" };
    }
    const target = getPlayerById(state.mapId, targetEntityId);
    if (!target || target.isDead) return { ok: false, reason: "TARGET_NOT_FOUND" };

    if (def.range > 0) {
      const dx = Math.abs(state.position.x - target.position.x);
      const dy = Math.abs(state.position.y - target.position.y);
      if (Math.max(dx, dy) > def.range) return { ok: false, reason: "OUT_OF_RANGE" };
    }

    cdMap.set(spellId, now);
    if (cost > 0) caster.mana -= cost;

    const effectMsg: ServerToClientMessage = {
      schemaVersion: SCHEMA_VERSION,
      type: "spell.effect",
      payload: {
        casterEntityId: state.entityId,
        spellId: def.id,
        targetEntityId,
      },
    };
    broadcastToMap(state.mapId, effectMsg, log);

    if (def.appliesStatus) {
      applyEffect(targetEntityId, def.appliesStatus, state.mapId, log, state.entityId, def.statusDurationMs);
    }

    return {
      ok: true,
      manaCost: cost,
      damageTarget: def.damage
        ? { entityId: targetEntityId, damage: withSpellDamageBonus(caster, def.damage)! }
        : undefined,
    };
  }

  if (def.targetType === "self") {
    cdMap.set(spellId, now);
    if (cost > 0) caster.mana -= cost;

    const effectMsg: ServerToClientMessage = {
      schemaVersion: SCHEMA_VERSION,
      type: "spell.effect",
      payload: {
        casterEntityId: state.entityId,
        spellId: def.id,
        targetEntityId: state.entityId,
      },
    };
    broadcastToMap(state.mapId, effectMsg, log);

    if (def.cleansesDebuffs) {
      cleansDebuffs(state.entityId, state.mapId, log);
    }
    if (def.appliesStatus) {
      applyEffect(state.entityId, def.appliesStatus, state.mapId, log, state.entityId, def.statusDurationMs);
    }

    return { ok: true, manaCost: cost };
  }

  if (def.targetType === "friendly") {
    if (!targetEntityId) return { ok: false, reason: "INVALID_TARGET" };

    if (def.range === 0 && targetEntityId !== state.entityId) {
      return { ok: false, reason: "SELF_ONLY" };
    }

    if (def.range > 0 && targetEntityId !== state.entityId) {
      const target = getPlayerById(state.mapId, targetEntityId);
      if (!target || target.isDead) return { ok: false, reason: "TARGET_NOT_FOUND" };
      const dx = Math.abs(state.position.x - target.position.x);
      const dy = Math.abs(state.position.y - target.position.y);
      if (Math.max(dx, dy) > def.range) return { ok: false, reason: "OUT_OF_RANGE" };
    }

    cdMap.set(spellId, now);
    if (cost > 0) caster.mana -= cost;

    const effectMsg: ServerToClientMessage = {
      schemaVersion: SCHEMA_VERSION,
      type: "spell.effect",
      payload: {
        casterEntityId: state.entityId,
        spellId: def.id,
        targetEntityId,
      },
    };
    broadcastToMap(state.mapId, effectMsg, log);

    if (def.cleansesDebuffs) {
      cleansDebuffs(targetEntityId, state.mapId, log);
    }
    if (def.appliesStatus) {
      applyEffect(targetEntityId, def.appliesStatus, state.mapId, log, state.entityId, def.statusDurationMs);
    }

    return { ok: true, manaCost: cost };
  }

  if (def.targetType === "ground") {
    if (!targetPosition) return { ok: false, reason: "MISSING_POSITION" };

    const dx = Math.abs(state.position.x - targetPosition.x);
    const dy = Math.abs(state.position.y - targetPosition.y);
    if (Math.max(dx, dy) > def.range) return { ok: false, reason: "OUT_OF_RANGE" };

    if (def.spawnsPersistentGroundEffectId) {
      const zoneDef = getGroundEffectDef(def.spawnsPersistentGroundEffectId);
      if (!zoneDef) return { ok: false, reason: "INVALID_GROUND_EFFECT" };

      cdMap.set(spellId, now);
      if (cost > 0) caster.mana -= cost;

      const effectMsg: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "spell.effect",
        payload: {
          casterEntityId: state.entityId,
          spellId: def.id,
          targetPosition: { ...targetPosition },
        },
      };
      broadcastToMap(state.mapId, effectMsg, log);

      const zoneInst = spawnPersistentGroundEffect({
        mapId: state.mapId,
        effectId: def.spawnsPersistentGroundEffectId,
        center: { ...targetPosition },
        sourceEntityId: state.entityId,
      });

      if (zoneInst && isTemporaryGroundInstance(zoneInst)) {
          const zoneMsg: ServerToClientMessage = {
            schemaVersion: SCHEMA_VERSION,
            type: "ground.zone.spawn",
            payload: {
              instanceId: zoneInst.instanceId,
              effectId: zoneInst.effectId,
              mapId: zoneInst.mapId,
              center: { ...zoneInst.center },
              placedAt: zoneInst.placedAt,
              expiresAt: zoneInst.expiresAt,
              sourceEntityId: zoneInst.sourceEntityId ?? undefined,
            },
          };
          broadcastToMap(state.mapId, zoneMsg, log);
          broadcastAdminDebugLog(
            "ground",
            `Zona temporal spawn: ${zoneInst.effectId}`,
            `caster ${caster.name} @ (${zoneInst.center.x},${zoneInst.center.y}) · hasta ${new Date(zoneInst.expiresAt).toISOString()}`,
          );
      }

      return { ok: true, manaCost: cost };
    }

    cdMap.set(spellId, now);
    if (cost > 0) caster.mana -= cost;

    const effectMsg: ServerToClientMessage = {
      schemaVersion: SCHEMA_VERSION,
      type: "spell.effect",
      payload: {
        casterEntityId: state.entityId,
        spellId: def.id,
        targetPosition: { ...targetPosition },
      },
    };
    broadcastToMap(state.mapId, effectMsg, log);

    const radius = def.radius ?? 0;
    const damageTargets: { entityId: string; damage: number }[] = [];

    if (def.damage && def.damage > 0) {
      for (const p of getPlayersInMap(state.mapId)) {
        if (p.isDead) continue;
        const pdx = Math.abs(p.position.x - targetPosition.x);
        const pdy = Math.abs(p.position.y - targetPosition.y);
        if (Math.max(pdx, pdy) <= radius) {
          damageTargets.push({
            entityId: p.entityId,
            damage: withSpellDamageBonus(caster, def.damage)!,
          });
        }
      }
    }

    if (def.appliesStatus) {
      for (const p of getPlayersInMap(state.mapId)) {
        if (p.isDead) continue;
        const pdx = Math.abs(p.position.x - targetPosition.x);
        const pdy = Math.abs(p.position.y - targetPosition.y);
        if (Math.max(pdx, pdy) <= radius) {
          applyEffect(p.entityId, def.appliesStatus, state.mapId, log, state.entityId, def.statusDurationMs);
        }
      }
    }

    return { ok: true, manaCost: cost, damageTargets: damageTargets.length > 0 ? damageTargets : undefined };
  }

  return { ok: false, reason: "UNSUPPORTED_TARGET_TYPE" };
}
