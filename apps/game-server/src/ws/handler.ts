import type { WebSocket } from "ws";
import type { Logger } from "pino";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import {
  SCHEMA_VERSION,
  MOVE_STEP_MS,
  CHAT_MAX_LENGTH,
  TICK_RATE,
  INITIAL_HEADING,
  RANGED_COOLDOWN_MS,
  RANGED_DAMAGE,
  RANGED_MAX_RANGE,
  defaultEquippedSpellSlots,
  sanitizeEquippedSpellSlots,
  safeParseClientToServerMessage,
  validateSpellLoadout,
  type ClientToServerMessage,
  type ServerToClientMessage,
} from "@ao-web/shared";
import {
  CONNECT_TIMEOUT_MS,
  SPAWN_X,
  SPAWN_Y,
  STUB_MAP_ID,
} from "../gameplay.js";
import { verifyAccessToken } from "../auth/tokens.js";
import {
  clearConnectTimeout,
  clearMoveTimer,
  clearRespawnTimer,
  getState,
  type GameConnectionState,
} from "./session.js";
import { sendServerMessage } from "./send.js";
import {
  addPlayerToMap,
  broadcastPositionToOthers,
  broadcastToMap,
  findFreeSpawnPosition,
  getEntityAt,
  getMapDefinition,
  getPlayerById,
  getAllMapIds,
  getPlayersInMap,
  findPlayerEntryByEntityId,
  relocatePlayer,
  removePlayerFromMap,
  tryMove,
  type PlayerEntry,
} from "../world/world.js";
import { buildMapGroundZoneHints, getBlockedTilesFlat } from "../world/mapData.js";
import { tryCastSpell, clearSpellCooldowns } from "../world/spellExecutor.js";
import {
  clearAllEffects,
  getEntityEffectiveMoveStepMs,
  isEntityTileMovementBlockedByStatus,
} from "../world/statusEffects.js";
import { applyDamage, applyFlatHeal } from "../world/playerDamage.js";
import { broadcastAdminDebugLog } from "./adminDebugBroadcast.js";
import { setPotionChannelTickHandler } from "../world/potionChannelRegistry.js";
import {
  applyBalancePatch,
  getBalanceSnapshot,
  getChannelHealHpPerTick,
  getChannelManaPerTick,
  getManaRegenAmount,
  getManaRegenTickMs,
  getMeleeCooldownMs,
  getPotionGlobalLockMs,
  resetBalance,
} from "../runtimeBalance.js";
import { activeConnections } from "./activeConnections.js";
import { effectiveMeleeDamage, scaledMaxHp, scaledMaxMana } from "../classScaling.js";
import {
  createRuntimeClass,
  deleteRuntimeClass,
  getPlayerClassCatalog,
  getRuntimeClassDef,
  hasRuntimeClass,
  listRuntimeClassEntries,
  resetRuntimeClassesToDefaults,
  updateRuntimeClass,
} from "../runtimeClasses.js";
import {
  reclampPlayerVitalsAndNotify,
  sendSpellLoadoutSyncToPlayer,
  syncOnlinePlayersAfterRuntimeClassChange,
  syncSpellLoadoutsAfterClassSpellAllowanceChange,
} from "../world/vitalsSync.js";
import {
  createRuntimeSpell,
  deleteRuntimeSpell,
  listRuntimeSpellsSorted,
  getRuntimeSpell,
  resetRuntimeSpellsToDefaults,
  updateRuntimeSpell,
} from "../runtimeSpells.js";
import {
  broadcastSpellCatalogSyncToAllInGame,
  reconcileWorldAfterSpellRegistryChange,
  sendSpellCatalogSyncToSocket,
} from "./spellCatalogSync.js";
import { getAccountById, getCharacterById, saveCharacterRuntime } from "../persistence/authDb.js";

function buildOnlinePlayersClassRows(): { entityId: string; name: string; classId: string }[] {
  const rows: { entityId: string; name: string; classId: string }[] = [];
  for (const mapId of getAllMapIds()) {
    for (const p of getPlayersInMap(mapId)) {
      rows.push({ entityId: p.entityId, name: p.name, classId: p.classId });
    }
  }
  return rows;
}

function countOnlinePlayersWithClass(classId: string): number {
  let n = 0;
  for (const mapId of getAllMapIds()) {
    for (const p of getPlayersInMap(mapId)) {
      if (p.classId === classId) n++;
    }
  }
  return n;
}

function adminClassesSuccessResponse(correlationId: string | undefined): ServerToClientMessage {
  return {
    schemaVersion: SCHEMA_VERSION,
    type: "admin.classes.response",
    correlationId,
    payload: {
      ok: true,
      classes: listRuntimeClassEntries(),
      onlinePlayers: buildOnlinePlayersClassRows(),
    },
  };
}

function adminClassesErrorResponse(
  correlationId: string | undefined,
  code: string,
  message: string,
): ServerToClientMessage {
  return {
    schemaVersion: SCHEMA_VERSION,
    type: "admin.classes.response",
    correlationId,
    payload: { ok: false, code, message },
  };
}

function adminSpellsSuccessResponse(correlationId: string | undefined): ServerToClientMessage {
  return {
    schemaVersion: SCHEMA_VERSION,
    type: "admin.spells.response",
    correlationId,
    payload: { ok: true, spells: listRuntimeSpellsSorted() },
  };
}

function adminSpellsErrorResponse(
  correlationId: string | undefined,
  code: string,
  message: string,
): ServerToClientMessage {
  return {
    schemaVersion: SCHEMA_VERSION,
    type: "admin.spells.response",
    correlationId,
    payload: { ok: false, code, message },
  };
}

/** Send mana state to a single player (only self sees mana). Values come from `PlayerEntry` (SSOT). */
function sendManaUpdate(ws: WebSocket, log: Logger, entry: PlayerEntry): void {
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.mana",
    payload: { mana: entry.mana, maxMana: entry.maxMana },
  };
  sendServerMessage(ws, log, msg);
}

/* ══════════════════════════════════════════════════════════════════════
 *  Mana regen tick — passive per-player regen for connected players.
 *  Runs on a single global interval to avoid per-socket timers.
 * ══════════════════════════════════════════════════════════════════════ */

let manaRegenHandle: ReturnType<typeof setInterval> | null = null;

function runManaRegenTick(): void {
  for (const [ws, wsLog] of activeConnections) {
    const st = getState(ws);
    if (st.phase !== "in_game" || st.isDead || !st.entityId || !st.mapId) continue;
    const entry = getPlayerById(st.mapId, st.entityId);
    if (!entry) continue;
    if (entry.mana >= entry.maxMana) continue;
    entry.mana = Math.min(entry.maxMana, entry.mana + getManaRegenAmount());
    sendManaUpdate(ws, wsLog, entry);
  }
}

function scheduleManaRegenInterval(): void {
  if (manaRegenHandle) clearInterval(manaRegenHandle);
  manaRegenHandle = setInterval(runManaRegenTick, getManaRegenTickMs());
  manaRegenHandle.unref();
}

scheduleManaRegenInterval();

/** After admin balance patch (same module, avoids import cycle with runtimeBalance callbacks). */
export function rescheduleManaRegenAfterBalancePatch(): void {
  scheduleManaRegenInterval();
}

function sendErrorProtocol(
  ws: WebSocket,
  log: Logger,
  code: string,
  message: string,
  correlationId?: string,
): void {
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "error.protocol",
    ...(correlationId ? { correlationId } : {}),
    payload: { code, message },
  };
  sendServerMessage(ws, log, msg);
}

function sendErrorAuth(
  ws: WebSocket,
  log: Logger,
  code: "TOKEN_EXPIRED" | "TOKEN_INVALID" | "FORBIDDEN",
  message: string,
  correlationId?: string,
): void {
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "error.auth",
    ...(correlationId ? { correlationId } : {}),
    payload: { code, message },
  };
  sendServerMessage(ws, log, msg);
}

function sendErrorGeneric(
  ws: WebSocket,
  log: Logger,
  code: string,
  message: string,
  retryable: boolean,
  correlationId?: string,
): void {
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "error.generic",
    ...(correlationId ? { correlationId } : {}),
    payload: { code, message, retryable },
  };
  sendServerMessage(ws, log, msg);
}

function headingFromDirection(d: "NORTH" | "EAST" | "SOUTH" | "WEST"): number {
  switch (d) {
    case "NORTH": return 0;
    case "EAST":  return 1;
    case "SOUTH": return 2;
    case "WEST":  return 3;
  }
}

function deltaFromDirection(d: "NORTH" | "EAST" | "SOUTH" | "WEST"): { dx: number; dy: number } {
  switch (d) {
    case "NORTH": return { dx: 0, dy: -1 };
    case "SOUTH": return { dx: 0, dy: 1 };
    case "EAST":  return { dx: 1, dy: 0 };
    case "WEST":  return { dx: -1, dy: 0 };
  }
}

const HEADING_DELTA: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: 0, dy: -1 },  // 0 = NORTH
  { dx: 1, dy: 0 },   // 1 = EAST
  { dx: 0, dy: 1 },   // 2 = SOUTH
  { dx: -1, dy: 0 },  // 3 = WEST
];

/**
 * Attempt to start a new tile-step using the buffered desiredDirection.
 * If player is already mid-step or there's no buffered direction, does nothing.
 * On success: updates position, sends state.position, broadcasts, schedules
 * step-completion timer.
 * On blocked: sends CORRECTION at current position, stays idle.
 */
function tryStartStep(
  ws: WebSocket,
  log: Logger,
  state: GameConnectionState,
): void {
  if (state.isMoving) return;
  if (!state.desiredDirection || state.lastBufferedSequence < 0) return;
  if (!state.entityId || !state.mapId || !state.position) return;
  if (isEntityTileMovementBlockedByStatus(state.entityId)) return;

  const direction = state.desiredDirection;
  const sequence = state.lastBufferedSequence;

  state.desiredDirection = null;
  state.lastBufferedSequence = -1;
  state.heading = headingFromDirection(direction);

  const { dx, dy } = deltaFromDirection(direction);
  const targetX = state.position.x + dx;
  const targetY = state.position.y + dy;
  const { position: finalPos, blocked } = tryMove(
    state.mapId, state.entityId, state.position, targetX, targetY,
  );

  const playerEntry = getPlayerById(state.mapId, state.entityId);

  if (blocked) {
    if (playerEntry) {
      playerEntry.heading = state.heading;
      playerEntry.lastProcessedSequence = state.lastProcessedSequence;
    }
    const posMsg: ServerToClientMessage = {
      schemaVersion: SCHEMA_VERSION,
      type: "state.position",
      payload: {
        sequence,
        entityId: state.entityId,
        mapId: state.mapId,
        position: { ...state.position },
        heading: state.heading,
        reason: "CORRECTION" as const,
      },
    };
    sendServerMessage(ws, log, posMsg);

    broadcastPositionToOthers(
      state.entityId, state.mapId, state.position, state.heading,
      sequence, "CORRECTION", log,
    );
    return;
  }

  state.position = finalPos;
  state.isMoving = true;

  relocatePlayer(state.mapId, state.entityId, finalPos);
  if (playerEntry) {
    playerEntry.heading = state.heading;
    playerEntry.lastProcessedSequence = state.lastProcessedSequence;
  }

  const posMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.position",
    payload: {
      sequence,
      entityId: state.entityId,
      mapId: state.mapId,
      position: { ...finalPos },
      heading: state.heading,
      reason: "MOVE" as const,
    },
  };
  sendServerMessage(ws, log, posMsg);

  broadcastPositionToOthers(
    state.entityId, state.mapId, finalPos, state.heading, sequence, "MOVE", log,
  );

  const stepMs = state.entityId
    ? getEntityEffectiveMoveStepMs(state.entityId)
    : MOVE_STEP_MS;
  state.moveTimer = setTimeout(() => {
    state.moveTimer = null;
    state.isMoving = false;
    if (state.desiredDirection && state.phase === "in_game") {
      tryStartStep(ws, log, state);
    }
  }, stepMs);
}

function handleAuthenticatedMessage(
  ws: WebSocket,
  log: Logger,
  state: GameConnectionState,
  msg: ClientToServerMessage,
): void {
  switch (msg.type) {
    case "session.connect": {
      sendErrorGeneric(ws, log, "SESSION_ALREADY_STARTED", "Ya se completó session.connect", false, msg.correlationId);
      return;
    }

    case "net.ping": {
      const pong: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "net.pong",
        correlationId: msg.correlationId,
        payload: { serverTime: new Date().toISOString() },
      };
      sendServerMessage(ws, log, pong);
      return;
    }

    case "game.enter": {
      if (state.phase === "in_game") {
        sendErrorGeneric(ws, log, "ALREADY_IN_GAME", "El personaje ya está en el mundo", false, msg.correlationId);
        return;
      }

      const characterId = msg.payload.characterId;
      if (!state.accountId) {
        sendErrorAuth(ws, log, "FORBIDDEN", "Cuenta no autenticada", msg.correlationId);
        return;
      }
      const persistedCharacter = getCharacterById(characterId);
      if (!persistedCharacter || persistedCharacter.accountId !== state.accountId) {
        sendErrorGeneric(ws, log, "CHARACTER_FORBIDDEN", "El personaje no pertenece a esta cuenta", false, msg.correlationId);
        return;
      }
      const entityId = randomUUID();
      const mapId = STUB_MAP_ID;
      const mapDef = getMapDefinition(mapId);
      if (!mapDef) {
        sendErrorGeneric(ws, log, "MAP_NOT_FOUND", "Mapa no encontrado", false, msg.correlationId);
        return;
      }

      const spawnPos = findFreeSpawnPosition(mapId, { x: SPAWN_X, y: SPAWN_Y });
      if (!spawnPos) {
        sendErrorGeneric(ws, log, "SPAWN_FULL", "No hay celdas libres para aparecer", false, msg.correlationId);
        return;
      }

      const position = spawnPos;
      const heading = INITIAL_HEADING;
      const name = persistedCharacter.name;
      const classId = hasRuntimeClass(persistedCharacter.classId) ? persistedCharacter.classId : "warrior";
      const classDef = getRuntimeClassDef(classId);
      const allowedSpellIds = [...classDef.allowedSpellIds];
      let equippedSpellSlots = sanitizeEquippedSpellSlots(persistedCharacter.equippedSpellSlots, allowedSpellIds);
      if (equippedSpellSlots.every((s) => s === null)) {
        equippedSpellSlots = defaultEquippedSpellSlots(allowedSpellIds);
      }
      const maxHp = scaledMaxHp(classId);
      const maxMana = scaledMaxMana(classId);
      const hp = Math.max(1, Math.min(persistedCharacter.hp, maxHp));
      const mana = Math.max(0, Math.min(persistedCharacter.mana, maxMana));

      state.phase = "in_game";
      state.characterId = characterId;
      state.entityId = entityId;
      state.mapId = mapId;
      state.position = { ...position };
      state.heading = heading;
      state.lastProcessedSequence = -1;
      state.isDead = false;
      state.channelHealingHeld = false;
      state.channelManaHeld = false;
      state.potionGlobalLockUntil = 0;

      const existing = getPlayersInMap(mapId).filter((p) => !p.isDead);

      const player: PlayerEntry = {
        ws,
        sessionId: state.sessionId!,
        accountId: state.accountId!,
        entityId,
        characterId,
        name,
        mapId,
        position: { ...position },
        heading,
        lastProcessedSequence: -1,
        hp,
        maxHp,
        mana,
        maxMana,
        isDead: false,
        killStreak: 0,
        classId,
        equippedSpellSlots,
      };
      addPlayerToMap(player, log);

      const spawn: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "game.spawn",
        correlationId: msg.correlationId,
        payload: {
          tickRate: TICK_RATE,
          mapId,
          mapWidth: mapDef.width,
          mapHeight: mapDef.height,
          blockedTiles: getBlockedTilesFlat(mapDef),
          mapGroundZones: buildMapGroundZoneHints(mapDef),
          self: {
            entityId,
            position: { ...position },
            heading,
            hp,
            maxHp,
            mana,
            maxMana,
            classId,
            className: classDef.name,
            canUseRanged: classDef.canUseRanged,
            allowedSpellIds,
            equippedSpellSlots,
          },
          snapshot: {
            players: existing.map((p) => ({
              entityId: p.entityId,
              name: p.name,
              position: { ...p.position },
              heading: p.heading,
              hp: p.hp,
              maxHp: p.maxHp,
            })),
          },
        },
      };
      sendServerMessage(ws, log, spawn);
      sendSpellCatalogSyncToSocket(ws, log);
      log.info({ entityId, name, mapId, classId }, "jugador entró al mundo");
      return;
    }

    case "move.intent": {
      if (state.phase !== "in_game" || !state.entityId || !state.mapId || !state.position) {
        sendErrorGeneric(ws, log, "NOT_IN_GAME", "Debe completarse game.enter antes de moverse", false, msg.correlationId);
        return;
      }
      if (state.isDead) return;

      const { sequence, direction } = msg.payload;

      if (sequence <= state.lastProcessedSequence) {
        sendErrorGeneric(ws, log, "INVALID_SEQUENCE", "Sequence debe ser creciente", false, msg.correlationId);
        return;
      }

      state.lastProcessedSequence = sequence;
      state.desiredDirection = direction;
      state.lastBufferedSequence = sequence;

      if (!state.isMoving) {
        tryStartStep(ws, log, state);
      }
      return;
    }

    case "chat.send": {
      if (state.phase !== "in_game" || !state.entityId || !state.mapId) {
        sendErrorGeneric(ws, log, "NOT_IN_GAME", "Debe estar en el juego para chatear", false, msg.correlationId);
        return;
      }

      const text = msg.payload.text.trim();
      if (text.length === 0 || text.length > CHAT_MAX_LENGTH) {
        sendErrorGeneric(ws, log, "INVALID_CHAT", "Mensaje vacío o demasiado largo", false, msg.correlationId);
        return;
      }

      const playerEntry = getPlayerById(state.mapId, state.entityId);
      const name = playerEntry?.name ?? state.entityId;

      const chatMsg: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "chat.message",
        payload: {
          channel: "map",
          entityId: state.entityId,
          name,
          mapId: state.mapId,
          text,
          timestamp: new Date().toISOString(),
        },
      };
      broadcastToMap(state.mapId, chatMsg, log);
      return;
    }

    /* ── Melee: frontal cell only ── */
    case "melee.intent": {
      if (state.phase !== "in_game" || !state.entityId || !state.mapId || !state.position) {
        sendErrorGeneric(ws, log, "NOT_IN_GAME", "Debe estar en el juego para atacar", false, msg.correlationId);
        return;
      }
      if (state.isDead) return;

      const now = Date.now();
      if (now - state.lastMeleeAt < getMeleeCooldownMs()) return;
      /* Consume cooldown on intent — whiffs respect tempo igual que un golpe. */
      state.lastMeleeAt = now;

      const hd = HEADING_DELTA[state.heading];
      if (!hd) return;

      const frontX = state.position.x + hd.dx;
      const frontY = state.position.y + hd.dy;

      const targetEntityId = getEntityAt(state.mapId, frontX, frontY);
      if (!targetEntityId || targetEntityId === state.entityId) {
        const selfEntry = getPlayerById(state.mapId, state.entityId);
        broadcastAdminDebugLog(
          "combat",
          "Melee miss",
          `${selfEntry?.name ?? state.entityId.slice(0, 8)}… · frente (${frontX},${frontY}) sin objetivo válido`,
        );
        return;
      }

      const target = getPlayerById(state.mapId, targetEntityId);
      if (!target || target.isDead) {
        broadcastAdminDebugLog("combat", "Melee miss", "objetivo muerto o no encontrado");
        return;
      }

      const attacker = getPlayerById(state.mapId, state.entityId);
      if (!attacker) return;
      const meleeDmg = effectiveMeleeDamage(attacker.classId);

      const hitMsg: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "combat.hit",
        payload: {
          kind: "melee" as const,
          attackerEntityId: state.entityId,
          targetEntityId: target.entityId,
          damage: meleeDmg,
        },
      };
      broadcastToMap(state.mapId, hitMsg, log);

      applyDamage(target, meleeDmg, state.entityId, state.mapId, log, "melee");
      state.potionGlobalLockUntil = Math.max(state.potionGlobalLockUntil, now + getPotionGlobalLockMs());
      return;
    }

    /* ── Ranged: click-targeted, distance validated ── */
    case "ranged.intent": {
      if (state.phase !== "in_game" || !state.entityId || !state.mapId || !state.position) {
        sendErrorGeneric(ws, log, "NOT_IN_GAME", "Debe estar en el juego para atacar", false, msg.correlationId);
        return;
      }
      if (state.isDead) return;

      const now = Date.now();
      if (now - state.lastRangedAt < RANGED_COOLDOWN_MS) return;

      const { targetEntityId } = msg.payload;
      if (targetEntityId === state.entityId) return;

      const attackerEntry = getPlayerById(state.mapId, state.entityId);
      if (!attackerEntry || !getRuntimeClassDef(attackerEntry.classId).canUseRanged) return;

      const target = getPlayerById(state.mapId, targetEntityId);
      if (!target || target.isDead) {
        broadcastAdminDebugLog("combat", "Ranged miss", "objetivo muerto o no encontrado");
        return;
      }

      const dx = Math.abs(state.position.x - target.position.x);
      const dy = Math.abs(state.position.y - target.position.y);
      if (Math.max(dx, dy) > RANGED_MAX_RANGE) {
        broadcastAdminDebugLog(
          "combat",
          "Ranged miss",
          `dist Chebyshev ${Math.max(dx, dy)} > ${RANGED_MAX_RANGE}`,
        );
        return;
      }

      state.lastRangedAt = now;

      const hitMsg: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "combat.hit",
        payload: {
          kind: "ranged" as const,
          attackerEntityId: state.entityId,
          targetEntityId,
          damage: RANGED_DAMAGE,
        },
      };
      broadcastToMap(state.mapId, hitMsg, log);

      applyDamage(target, RANGED_DAMAGE, state.entityId, state.mapId, log, "ranged");
      return;
    }

    case "spell.cast": {
      if (state.phase !== "in_game" || !state.entityId || !state.mapId || !state.position) {
        sendErrorGeneric(ws, log, "NOT_IN_GAME", "Debe estar en el juego para castear", false, msg.correlationId);
        return;
      }
      if (state.isDead) return;

      const casterEntry = getPlayerById(state.mapId, state.entityId);
      if (!casterEntry) return;
      const spellId = msg.payload.spellId;
      if (!getRuntimeSpell(spellId)) {
        log.debug({ spellId }, "spell.cast: hechizo desconocido");
        broadcastAdminDebugLog(
          "combat",
          `Spell rechazado: ${spellId}`,
          `UNKNOWN_SPELL · ${casterEntry.name}`,
        );
        return;
      }
      const casterClass = getRuntimeClassDef(casterEntry.classId);
      if (!casterClass.allowedSpellIds.includes(spellId)) {
        log.debug({ spellId, classId: casterEntry.classId }, "spell.cast: no permitido para la clase");
        broadcastAdminDebugLog(
          "combat",
          `Spell rechazado: ${spellId}`,
          `NOT_ALLOWED_FOR_CLASS · ${casterEntry.classId}`,
        );
        return;
      }

      const castPos = msg.payload.targetPosition as { x: number; y: number } | undefined;
      const result = tryCastSpell(state, spellId, msg.payload.targetEntityId, log, castPos);
      if (!result.ok) {
        if (result.reason === "NOT_ENOUGH_MANA") {
          sendErrorGeneric(ws, log, "NOT_ENOUGH_MANA", "Maná insuficiente", false, msg.correlationId);
        }
        log.debug({ spellId, reason: result.reason }, "spell cast rejected");
        broadcastAdminDebugLog(
          "combat",
          `Spell rechazado: ${spellId}`,
          `${result.reason ?? "UNKNOWN"} · ${casterEntry.name}`,
        );
        return;
      }

      broadcastAdminDebugLog("combat", `Cast OK: ${spellId}`, casterEntry.name);

      const spellLockAt = Date.now();
      state.potionGlobalLockUntil = Math.max(state.potionGlobalLockUntil, spellLockAt + getPotionGlobalLockMs());
      broadcastAdminDebugLog(
        "resource",
        "Lock global post-spell",
        `+${getPotionGlobalLockMs()}ms (pociones/canales)`,
      );

      if (result.manaCost && result.manaCost > 0) {
        sendManaUpdate(ws, log, casterEntry);
      }

      if (result.damageTarget) {
        const target = getPlayerById(state.mapId, result.damageTarget.entityId);
        if (target && !target.isDead) {
          const hitMsg: ServerToClientMessage = {
            schemaVersion: SCHEMA_VERSION,
            type: "combat.hit",
            payload: {
              kind: "spell" as const,
              attackerEntityId: state.entityId,
              targetEntityId: result.damageTarget.entityId,
              damage: result.damageTarget.damage,
            },
          };
          broadcastToMap(state.mapId, hitMsg, log);
          applyDamage(target, result.damageTarget.damage, state.entityId, state.mapId, log, "spell");
        }
      }

      if (result.damageTargets) {
        for (const dt of result.damageTargets) {
          const target = getPlayerById(state.mapId, dt.entityId);
          if (target && !target.isDead) {
            const hitMsg: ServerToClientMessage = {
              schemaVersion: SCHEMA_VERSION,
              type: "combat.hit",
              payload: {
                kind: "spell" as const,
                attackerEntityId: state.entityId,
                targetEntityId: dt.entityId,
                damage: dt.damage,
              },
            };
            broadcastToMap(state.mapId, hitMsg, log);
            applyDamage(target, dt.damage, state.entityId, state.mapId, log, "spell");
          }
        }
      }
      return;
    }

    case "spell.loadout.request": {
      if (state.phase !== "in_game" || !state.entityId || !state.mapId) {
        sendErrorGeneric(ws, log, "NOT_IN_GAME", "Debe estar en el juego", false, msg.correlationId);
        return;
      }
      const entry = getPlayerById(state.mapId, state.entityId);
      if (!entry) return;
      const cdef = getRuntimeClassDef(entry.classId);
      const slots = msg.payload.slots;
      if (!validateSpellLoadout(slots, cdef.allowedSpellIds)) {
        sendErrorGeneric(ws, log, "INVALID_LOADOUT", "Barra inválida o hechizo no permitido", false, msg.correlationId);
        return;
      }
      for (const s of slots) {
        if (s !== null && !getRuntimeSpell(s)) {
          sendErrorGeneric(ws, log, "INVALID_LOADOUT", "Hechizo desconocido", false, msg.correlationId);
          return;
        }
      }
      entry.equippedSpellSlots = slots;
      sendSpellLoadoutSyncToPlayer(entry, log);
      return;
    }

    case "potion.channel": {
      if (state.phase !== "in_game") return;
      if (state.isDead) {
        state.channelHealingHeld = false;
        state.channelManaHeld = false;
        return;
      }
      const prevH = state.channelHealingHeld;
      const prevM = state.channelManaHeld;
      state.channelHealingHeld = msg.payload.healingHeld;
      state.channelManaHeld = msg.payload.manaHeld;
      if (state.entityId && state.mapId) {
        const who = getPlayerById(state.mapId, state.entityId)?.name ?? `${state.entityId.slice(0, 8)}…`;
        if (prevH !== state.channelHealingHeld) {
          broadcastAdminDebugLog(
            "resource",
            state.channelHealingHeld ? "Canal vida INICIO" : "Canal vida FIN",
            who,
          );
        }
        if (prevM !== state.channelManaHeld) {
          broadcastAdminDebugLog(
            "resource",
            state.channelManaHeld ? "Canal maná INICIO" : "Canal maná FIN",
            who,
          );
        }
      }
      return;
    }

    case "admin.balance.request": {
      if (state.accountRole !== "admin") {
        sendErrorGeneric(ws, log, "ADMIN_ONLY", "No autorizado", false, msg.correlationId);
        return;
      }
      const pl = msg.payload;
      if (pl.action === "get") {
        const out: ServerToClientMessage = {
          schemaVersion: SCHEMA_VERSION,
          type: "admin.balance.response",
          correlationId: msg.correlationId,
          payload: { ok: true, config: getBalanceSnapshot() },
        };
        sendServerMessage(ws, log, out);
        return;
      }
      if (pl.action === "reset") {
        resetBalance();
        broadcastAdminDebugLog("admin", "Balance: reset a defaults (RAM)", "");
        const out: ServerToClientMessage = {
          schemaVersion: SCHEMA_VERSION,
          type: "admin.balance.response",
          correlationId: msg.correlationId,
          payload: { ok: true, config: getBalanceSnapshot() },
        };
        sendServerMessage(ws, log, out);
        return;
      }
      const applied = applyBalancePatch(pl.patch);
      if (!applied.ok) {
        broadcastAdminDebugLog("error", "Balance: patch rechazado", applied.message);
        const errOut: ServerToClientMessage = {
          schemaVersion: SCHEMA_VERSION,
          type: "admin.balance.response",
          correlationId: msg.correlationId,
          payload: { ok: false, code: "INVALID_PATCH", message: applied.message },
        };
        sendServerMessage(ws, log, errOut);
        return;
      }
      broadcastAdminDebugLog("admin", "Balance: patch aplicado", Object.keys(pl.patch).join(", "));
      const okOut: ServerToClientMessage = {
        schemaVersion: SCHEMA_VERSION,
        type: "admin.balance.response",
        correlationId: msg.correlationId,
        payload: { ok: true, config: getBalanceSnapshot() },
      };
      sendServerMessage(ws, log, okOut);
      return;
    }

    case "admin.classes.request": {
      if (state.accountRole !== "admin") {
        sendErrorGeneric(ws, log, "ADMIN_ONLY", "No autorizado", false, msg.correlationId);
        return;
      }
      const pl = msg.payload;
      const cid = msg.correlationId;

      if (pl.action === "list") {
        sendServerMessage(ws, log, adminClassesSuccessResponse(cid));
        return;
      }

      if (pl.action === "create") {
        const r = createRuntimeClass(pl.id, pl.def);
        if (!r.ok) {
          broadcastAdminDebugLog("error", `Clases: crear falló (${pl.id})`, r.message);
          sendServerMessage(ws, log, adminClassesErrorResponse(cid, "CREATE_FAILED", r.message));
          return;
        }
        broadcastAdminDebugLog("admin", `Clase creada: ${pl.id}`, pl.def.name);
        sendServerMessage(ws, log, adminClassesSuccessResponse(cid));
        return;
      }

      if (pl.action === "update") {
        const r = updateRuntimeClass(pl.id, pl.patch);
        if (!r.ok) {
          broadcastAdminDebugLog("error", `Clases: actualizar falló (${pl.id})`, r.message);
          sendServerMessage(ws, log, adminClassesErrorResponse(cid, "UPDATE_FAILED", r.message));
          return;
        }
        syncOnlinePlayersAfterRuntimeClassChange(log, pl.id);
        syncSpellLoadoutsAfterClassSpellAllowanceChange(log, pl.id);
        broadcastAdminDebugLog("admin", `Clase actualizada: ${pl.id}`, Object.keys(pl.patch).join(", "));
        sendServerMessage(ws, log, adminClassesSuccessResponse(cid));
        return;
      }

      if (pl.action === "delete") {
        if (countOnlinePlayersWithClass(pl.id) > 0) {
          broadcastAdminDebugLog("error", `Clases: borrar rechazado (${pl.id})`, "CLASS_IN_USE");
          sendServerMessage(
            ws,
            log,
            adminClassesErrorResponse(
              cid,
              "CLASS_IN_USE",
              "Hay jugadores conectados con esta clase; reasígnalos antes de borrar",
            ),
          );
          return;
        }
        const r = deleteRuntimeClass(pl.id);
        if (!r.ok) {
          broadcastAdminDebugLog("error", `Clases: borrar falló (${pl.id})`, r.message);
          sendServerMessage(ws, log, adminClassesErrorResponse(cid, "DELETE_FAILED", r.message));
          return;
        }
        broadcastAdminDebugLog("admin", `Clase eliminada: ${pl.id}`, "");
        sendServerMessage(ws, log, adminClassesSuccessResponse(cid));
        return;
      }

      if (pl.action === "assignPlayer") {
        if (!hasRuntimeClass(pl.classId)) {
          broadcastAdminDebugLog("error", "Clases: assignPlayer", "UNKNOWN_CLASS");
          sendServerMessage(ws, log, adminClassesErrorResponse(cid, "UNKNOWN_CLASS", "Clase no existe"));
          return;
        }
        const found = findPlayerEntryByEntityId(pl.entityId);
        if (!found) {
          broadcastAdminDebugLog("error", "Clases: assignPlayer", "PLAYER_NOT_FOUND");
          sendServerMessage(ws, log, adminClassesErrorResponse(cid, "PLAYER_NOT_FOUND", "Jugador no encontrado"));
          return;
        }
        found.entry.classId = pl.classId;
        const newDef = getRuntimeClassDef(found.entry.classId);
        let eq = sanitizeEquippedSpellSlots(found.entry.equippedSpellSlots, newDef.allowedSpellIds);
        if (eq.every((s) => s === null)) {
          eq = defaultEquippedSpellSlots(newDef.allowedSpellIds);
        }
        found.entry.equippedSpellSlots = eq;
        reclampPlayerVitalsAndNotify(found.mapId, found.entry, log, { sendClassToSelf: true });
        sendSpellLoadoutSyncToPlayer(found.entry, log);
        broadcastAdminDebugLog(
          "admin",
          "Clase asignada a jugador",
          `${pl.entityId.slice(0, 8)}… → ${pl.classId}`,
        );
        sendServerMessage(ws, log, adminClassesSuccessResponse(cid));
        return;
      }

      if (pl.action === "resetDefaults") {
        resetRuntimeClassesToDefaults();
        syncOnlinePlayersAfterRuntimeClassChange(log, null);
        syncSpellLoadoutsAfterClassSpellAllowanceChange(log, null);
        broadcastAdminDebugLog("admin", "Clases: reset runtime a defaults", "");
        sendServerMessage(ws, log, adminClassesSuccessResponse(cid));
        return;
      }

      return;
    }

    case "admin.spells.request": {
      if (state.accountRole !== "admin") {
        sendErrorGeneric(ws, log, "ADMIN_ONLY", "No autorizado", false, msg.correlationId);
        return;
      }
      const pl = msg.payload;
      const cid = msg.correlationId;

      if (pl.action === "list") {
        sendServerMessage(ws, log, adminSpellsSuccessResponse(cid));
        return;
      }

      if (pl.action === "resetDefaults") {
        resetRuntimeSpellsToDefaults();
        reconcileWorldAfterSpellRegistryChange(log);
        broadcastAdminDebugLog("admin", "Hechizos: reset a defaults shared", "");
        sendServerMessage(ws, log, adminSpellsSuccessResponse(cid));
        return;
      }

      if (pl.action === "delete") {
        const r = deleteRuntimeSpell(pl.id);
        if (!r.ok) {
          broadcastAdminDebugLog("error", `Hechizos: borrar (${pl.id})`, r.message);
          sendServerMessage(ws, log, adminSpellsErrorResponse(cid, "DELETE_FAILED", r.message));
          return;
        }
        reconcileWorldAfterSpellRegistryChange(log);
        broadcastAdminDebugLog("admin", `Hechizo eliminado: ${pl.id}`, "");
        sendServerMessage(ws, log, adminSpellsSuccessResponse(cid));
        return;
      }

      if (pl.action === "create") {
        const r = createRuntimeSpell(pl.id, pl.def);
        if (!r.ok) {
          broadcastAdminDebugLog("error", `Hechizos: crear (${pl.id})`, r.message);
          sendServerMessage(ws, log, adminSpellsErrorResponse(cid, "CREATE_FAILED", r.message));
          return;
        }
        broadcastSpellCatalogSyncToAllInGame(log);
        broadcastAdminDebugLog("admin", `Hechizo creado: ${pl.id}`, pl.def.name);
        sendServerMessage(ws, log, adminSpellsSuccessResponse(cid));
        return;
      }

      if (pl.action === "update") {
        const r = updateRuntimeSpell(pl.id, pl.def);
        if (!r.ok) {
          broadcastAdminDebugLog("error", `Hechizos: actualizar (${pl.id})`, r.message);
          sendServerMessage(ws, log, adminSpellsErrorResponse(cid, "UPDATE_FAILED", r.message));
          return;
        }
        broadcastSpellCatalogSyncToAllInGame(log);
        broadcastAdminDebugLog("admin", `Hechizo actualizado: ${pl.id}`, "");
        sendServerMessage(ws, log, adminSpellsSuccessResponse(cid));
        return;
      }

      return;
    }

    default: {
      const _exhaustive: never = msg;
      return _exhaustive;
    }
  }
}

export function attachWebSocketHandlers(ws: WebSocket, log: Logger): void {
  const state = getState(ws);
  activeConnections.set(ws, log);

  state.connectTimeout = setTimeout(() => {
    if (state.phase !== "await_connect") return;
    log.warn("timeout: session.connect no recibido");
    sendErrorProtocol(ws, log, "EXPECTED_SESSION_CONNECT", "El primer mensaje debe ser session.connect dentro de 5 segundos");
    ws.close(4400, "protocol timeout");
  }, CONNECT_TIMEOUT_MS);

  ws.on("message", (data) => {
    const text = typeof data === "string" ? data : data.toString("utf8");
    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      sendErrorProtocol(ws, log, "INVALID_JSON", "El cuerpo no es JSON válido");
      if (state.phase === "await_connect") {
        clearConnectTimeout(state);
        ws.close(4400, "invalid json");
      }
      return;
    }

    const validated = safeParseClientToServerMessage(parsed);
    if (!validated.ok) {
      log.warn({ issues: validated.error.flatten() }, "mensaje cliente inválido");
      sendErrorProtocol(ws, log, "INVALID_MESSAGE", "Mensaje no conforme al protocolo v0");
      if (state.phase === "await_connect") {
        clearConnectTimeout(state);
        ws.close(4400, "invalid message");
      }
      return;
    }

    const msg = validated.data;

    if (state.phase === "await_connect") {
      if (msg.type !== "session.connect") {
        clearConnectTimeout(state);
        sendErrorProtocol(
          ws, log, "EXPECTED_SESSION_CONNECT", "El primer mensaje debe ser session.connect",
          "correlationId" in msg && typeof msg.correlationId === "string" ? msg.correlationId : undefined,
        );
        ws.close(4400, "protocol violation");
        return;
      }

      clearConnectTimeout(state);

      try {
        const claims = verifyAccessToken(msg.payload.accessToken);
        const account = getAccountById(claims.sub);
        if (!account) {
          sendErrorAuth(ws, log, "FORBIDDEN", "Cuenta no encontrada", msg.correlationId);
          ws.close(4001, "auth failed");
          return;
        }
        state.accountId = account.id;
        state.accountRole = account.role;
        state.sessionId = randomUUID();
        state.phase = "authenticated";

        const connected: ServerToClientMessage = {
          schemaVersion: SCHEMA_VERSION,
          type: "session.connected",
          correlationId: msg.correlationId,
          payload: {
            sessionId: state.sessionId,
            serverTime: new Date().toISOString(),
            protocolVersion: 0,
            playerClassCatalog: getPlayerClassCatalog(),
          },
        };
        sendServerMessage(ws, log, connected);
        log.info({ sessionId: state.sessionId, accountId: state.accountId }, "session autenticada");
      } catch (e) {
        log.warn({ err: e }, "JWT inválido");
        const code = e instanceof jwt.TokenExpiredError ? ("TOKEN_EXPIRED" as const) : ("TOKEN_INVALID" as const);
        const human = code === "TOKEN_EXPIRED" ? "Token de acceso expirado" : "Token de acceso inválido";
        sendErrorAuth(ws, log, code, human, msg.correlationId);
        ws.close(4001, "auth failed");
      }
      return;
    }

    handleAuthenticatedMessage(ws, log, state, msg);
  });

  ws.on("close", (code, reason) => {
    activeConnections.delete(ws);
    state.channelHealingHeld = false;
    state.channelManaHeld = false;
    clearConnectTimeout(state);
    clearMoveTimer(state);
    clearRespawnTimer(state);
    if (state.entityId) {
      clearAllEffects(state.entityId);
      clearSpellCooldowns(state.entityId);
    }
    if (state.entityId && state.mapId && state.characterId) {
      const entry = getPlayerById(state.mapId, state.entityId);
      if (entry) {
        saveCharacterRuntime({
          characterId: state.characterId,
          classId: entry.classId,
          hp: entry.hp,
          maxHp: entry.maxHp,
          mana: entry.mana,
          maxMana: entry.maxMana,
          equippedSpellSlots: entry.equippedSpellSlots,
        });
      }
    }
    if (state.entityId && state.mapId) {
      removePlayerFromMap(state.entityId, state.mapId, log);
      log.info({ entityId: state.entityId, mapId: state.mapId }, "jugador removido del mundo");
    }
    log.info({ code, reason: reason.toString() }, "ws cerrado");
  });

  ws.on("error", (err) => {
    clearConnectTimeout(state);
    log.error({ err }, "error ws");
  });
}

setPotionChannelTickHandler((now) => {
  for (const [ws, wsLog] of activeConnections) {
    const state = getState(ws);
    if (state.phase !== "in_game" || state.isDead || !state.entityId || !state.mapId) continue;
    if (!state.channelHealingHeld && !state.channelManaHeld) continue;

    const entry = getPlayerById(state.mapId, state.entityId);
    if (!entry) continue;

    if (now < state.potionGlobalLockUntil) continue;

    if (state.channelHealingHeld && entry.hp < entry.maxHp) {
      applyFlatHeal(entry, state.mapId, getChannelHealHpPerTick(), wsLog);
    }
    if (state.channelManaHeld && entry.mana < entry.maxMana) {
      entry.mana = Math.min(entry.maxMana, entry.mana + getChannelManaPerTick());
      sendManaUpdate(ws, wsLog, entry);
    }
  }
});
