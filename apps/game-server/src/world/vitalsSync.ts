/**
 * After admin balance or class definition changes, clamp online players and notify clients.
 */
import type { Logger } from "pino";
import {
  SCHEMA_VERSION,
  defaultEquippedSpellSlots,
  sanitizeEquippedSpellSlots,
  type EquippedSpellSlots,
  type ServerToClientMessage,
} from "@ao-web/shared";
import { scaledMaxHp, scaledMaxMana } from "../classScaling.js";
import { getRuntimeClassDef } from "../runtimeClasses.js";
import { sendServerMessage } from "../ws/send.js";
import { broadcastToMap, getAllMapIds, getPlayersInMap, type PlayerEntry } from "./world.js";

export function syncOnlinePlayersVitalsAfterBalanceChange(log: Logger): void {
  for (const mapId of getAllMapIds()) {
    for (const p of getPlayersInMap(mapId)) {
      p.maxHp = scaledMaxHp(p.classId);
      p.maxMana = scaledMaxMana(p.classId);
      if (p.isDead) continue;

      p.hp = Math.min(p.hp, p.maxHp);
      p.mana = Math.min(p.mana, p.maxMana);

      const hpMsg: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "state.hp",
        payload: { entityId: p.entityId, hp: p.hp, maxHp: p.maxHp },
      };
      broadcastToMap(mapId, hpMsg, log);

      const manaMsg: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "state.mana",
        payload: { mana: p.mana, maxMana: p.maxMana },
      };
      sendServerMessage(p.ws, log, manaMsg);
    }
  }
}

function sendStateClassToPlayer(ws: PlayerEntry["ws"], log: Logger, p: PlayerEntry): void {
  const def = getRuntimeClassDef(p.classId);
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.class",
    payload: {
      entityId: p.entityId,
      classId: p.classId,
      className: def.name,
      canUseRanged: def.canUseRanged,
    },
  };
  sendServerMessage(ws, log, msg);
}

/** Recompute max vitals from current class + balance, clamp, notify HP/Mana broadcast + optional class UI sync. */
export function reclampPlayerVitalsAndNotify(
  mapId: string,
  p: PlayerEntry,
  log: Logger,
  options: { sendClassToSelf: boolean },
): void {
  p.maxHp = scaledMaxHp(p.classId);
  p.maxMana = scaledMaxMana(p.classId);
  if (!p.isDead) {
    p.hp = Math.min(p.hp, p.maxHp);
    p.mana = Math.min(p.mana, p.maxMana);
  }

  const hpMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.hp",
    payload: { entityId: p.entityId, hp: p.hp, maxHp: p.maxHp },
  };
  broadcastToMap(mapId, hpMsg, log);

  const manaMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.mana",
    payload: { mana: p.mana, maxMana: p.maxMana },
  };
  sendServerMessage(p.ws, log, manaMsg);

  if (options.sendClassToSelf) {
    sendStateClassToPlayer(p.ws, log, p);
  }
}

/**
 * When a class definition changes (or reset), update every online player using that class (`null` = all).
 */
export function syncOnlinePlayersAfterRuntimeClassChange(
  log: Logger,
  affectedClassId: string | null,
): void {
  for (const mapId of getAllMapIds()) {
    for (const p of getPlayersInMap(mapId)) {
      if (affectedClassId !== null && p.classId !== affectedClassId) continue;
      reclampPlayerVitalsAndNotify(mapId, p, log, { sendClassToSelf: true });
    }
  }
}

export function sendSpellLoadoutSyncToPlayer(p: PlayerEntry, log: Logger): void {
  const def = getRuntimeClassDef(p.classId);
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "spell.loadout.sync",
    payload: {
      allowedSpellIds: [...def.allowedSpellIds],
      equippedSpellSlots: [...p.equippedSpellSlots] as EquippedSpellSlots,
    },
  };
  sendServerMessage(p.ws, log, msg);
}

/**
 * After allowed spells for a class change, strip invalid bar entries; if bar empty, apply defaults.
 */
export function syncSpellLoadoutsAfterClassSpellAllowanceChange(
  log: Logger,
  affectedClassId: string | null,
): void {
  for (const mapId of getAllMapIds()) {
    for (const p of getPlayersInMap(mapId)) {
      if (affectedClassId !== null && p.classId !== affectedClassId) continue;
      const def = getRuntimeClassDef(p.classId);
      let eq = sanitizeEquippedSpellSlots(p.equippedSpellSlots, def.allowedSpellIds);
      if (eq.every((s) => s === null)) {
        eq = defaultEquippedSpellSlots(def.allowedSpellIds);
      }
      p.equippedSpellSlots = eq;
      sendSpellLoadoutSyncToPlayer(p, log);
    }
  }
}
