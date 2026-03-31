/**
 * Player HP changes, death, and respawn — shared by combat handlers and
 * environmental systems (e.g. persistent ground hazards) without importing ws/handler.
 */
import type { Logger } from "pino";
import {
  SCHEMA_VERSION,
  PLAYER_RESPAWN_MS,
  INITIAL_HEADING,
  getXpMultiplier,
  type ServerToClientMessage,
} from "@ao-web/shared";
import { clearMoveTimer, getState, type GameConnectionState } from "../ws/session.js";
import { sendServerMessage } from "../ws/send.js";
import { SPAWN_X, SPAWN_Y } from "../gameplay.js";
import {
  broadcastToMap,
  findFreeSpawnPosition,
  getPlayerById,
  relocatePlayer,
  type PlayerEntry,
} from "./world.js";
import { clearSpellCooldowns } from "./spellExecutor.js";
import { clearAllEffects } from "./statusEffects.js";
import { broadcastAdminDebugLog } from "../ws/adminDebugBroadcast.js";

/** Origen del daño para logs admin (no incluye daño ambiental por tick). */
export type AdminCombatDamageSource = "melee" | "ranged" | "spell";

function getStateByEntityId(entry: PlayerEntry): GameConnectionState | null {
  return getState(entry.ws);
}

export function applyDamage(
  target: PlayerEntry,
  damage: number,
  killerEntityId: string,
  mapId: string,
  log: Logger,
  adminCombat?: AdminCombatDamageSource,
): void {
  target.hp = Math.max(0, target.hp - damage);

  if (adminCombat && damage > 0) {
    const killer = getPlayerById(mapId, killerEntityId);
    const killerLabel = killer?.name ?? `${killerEntityId.slice(0, 8)}…`;
    broadcastAdminDebugLog(
      "combat",
      `Daño ${adminCombat} −${damage} HP → ${target.name}`,
      `por ${killerLabel}`,
    );
  }

  const hpMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.hp",
    payload: { entityId: target.entityId, hp: target.hp, maxHp: target.maxHp },
  };
  broadcastToMap(mapId, hpMsg, log);

  if (target.hp <= 0) {
    handleDeath(target, killerEntityId, mapId, log);
  }
}

/** Instant heal (potions). Updates `PlayerEntry` HP and broadcasts `state.hp`. */
export function applyFlatHeal(target: PlayerEntry, mapId: string, amount: number, log: Logger): void {
  target.hp = Math.min(target.maxHp, target.hp + amount);

  const hpMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.hp",
    payload: { entityId: target.entityId, hp: target.hp, maxHp: target.maxHp },
  };
  broadcastToMap(mapId, hpMsg, log);
}

function handleDeath(
  target: PlayerEntry,
  killerEntityId: string,
  mapId: string,
  log: Logger,
): void {
  target.isDead = true;

  const targetState = getStateByEntityId(target);
  if (targetState) {
    targetState.isDead = true;
    clearMoveTimer(targetState);
    targetState.killStreak = 0;
    targetState.channelHealingHeld = false;
    targetState.channelManaHeld = false;
  }
  target.killStreak = 0;

  clearAllEffects(target.entityId);
  clearSpellCooldowns(target.entityId);

  const killer = getPlayerById(mapId, killerEntityId);
  const killerState = killer ? getStateByEntityId(killer) : null;
  if (killer && killerState) {
    killerState.killStreak++;
    killer.killStreak = killerState.killStreak;

    const statsMsg: ServerToClientMessage = {
      schemaVersion: SCHEMA_VERSION,
      type: "player.stats",
      payload: {
        entityId: killerEntityId,
        killStreak: killerState.killStreak,
        xpMultiplier: getXpMultiplier(killerState.killStreak),
      },
    };
    broadcastToMap(mapId, statsMsg, log);
  }

  const deathMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "entity.death",
    payload: { entityId: target.entityId, killerEntityId },
  };
  broadcastToMap(mapId, deathMsg, log);
  log.info({ entityId: target.entityId, killerEntityId }, "jugador muerto");

  broadcastAdminDebugLog(
    "combat",
    `Muerte: ${target.name}`,
    `killer=${killer?.name ?? `${killerEntityId.slice(0, 8)}…`}`,
  );

  if (targetState) {
    targetState.respawnTimer = setTimeout(() => {
      targetState.respawnTimer = null;
      doRespawn(target, targetState, mapId, log);
    }, PLAYER_RESPAWN_MS);
  }
}

function doRespawn(
  entry: PlayerEntry,
  targetState: GameConnectionState,
  mapId: string,
  log: Logger,
): void {
  const spawnPos = findFreeSpawnPosition(mapId, { x: SPAWN_X, y: SPAWN_Y });
  if (!spawnPos) {
    log.error({ entityId: entry.entityId }, "no hay celda libre para respawn");
    return;
  }

  entry.isDead = false;
  entry.hp = entry.maxHp;
  entry.mana = entry.maxMana;
  entry.heading = INITIAL_HEADING;
  relocatePlayer(mapId, entry.entityId, spawnPos);

  targetState.isDead = false;
  targetState.channelHealingHeld = false;
  targetState.channelManaHeld = false;
  targetState.potionGlobalLockUntil = 0;
  targetState.position = { ...spawnPos };
  targetState.heading = INITIAL_HEADING;
  targetState.isMoving = false;
  targetState.desiredDirection = null;

  const respawnMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "entity.respawn",
    payload: {
      entityId: entry.entityId,
      position: { ...spawnPos },
      heading: INITIAL_HEADING,
      hp: entry.maxHp,
      maxHp: entry.maxHp,
    },
  };
  broadcastToMap(mapId, respawnMsg, log);

  const manaMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.mana",
    payload: { mana: entry.mana, maxMana: entry.maxMana },
  };
  sendServerMessage(entry.ws, log, manaMsg);

  log.info({ entityId: entry.entityId, position: spawnPos }, "jugador respawneó");

  broadcastAdminDebugLog(
    "combat",
    `Respawn: ${entry.name}`,
    `HP/Mana al máximo @ (${spawnPos.x},${spawnPos.y})`,
  );
}
