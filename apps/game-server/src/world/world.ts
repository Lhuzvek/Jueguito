import type { WebSocket } from "ws";
import type { Logger } from "pino";
import type { EquippedSpellSlots, ServerToClientMessage } from "@ao-web/shared";
import { SCHEMA_VERSION } from "@ao-web/shared";
import { sendServerMessage } from "../ws/send.js";
import { getMapDefinition, isWalkable, type MapDefinition } from "./mapData.js";
import { MAX_SPAWN_RADIUS } from "../gameplay.js";

/* ══════════════════════════════════════════════════════════════════════
 *  Player entry
 * ══════════════════════════════════════════════════════════════════════ */

export interface PlayerEntry {
  ws: WebSocket;
  sessionId: string;
  accountId: string;
  entityId: string;
  characterId: string;
  name: string;
  mapId: string;
  position: { x: number; y: number };
  heading: number;
  lastProcessedSequence: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  isDead: boolean;
  killStreak: number;
  classId: string;
  equippedSpellSlots: EquippedSpellSlots;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Entity registry — mapId → entityId → PlayerEntry
 * ══════════════════════════════════════════════════════════════════════ */

const mapPlayers = new Map<string, Map<string, PlayerEntry>>();

function getOrCreatePlayerMap(mapId: string): Map<string, PlayerEntry> {
  let m = mapPlayers.get(mapId);
  if (!m) {
    m = new Map();
    mapPlayers.set(mapId, m);
  }
  return m;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Occupancy grid — mapId → "x,y" → entityId
 *
 *  O(1) spatial lookup for tile occupancy. Every alive or dead entity
 *  in a map has exactly one entry in the grid matching its position.
 * ══════════════════════════════════════════════════════════════════════ */

const tileOccupancy = new Map<string, Map<string, string>>();

function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

function getOrCreateOccupancy(mapId: string): Map<string, string> {
  let m = tileOccupancy.get(mapId);
  if (!m) {
    m = new Map();
    tileOccupancy.set(mapId, m);
  }
  return m;
}

function occupyTile(mapId: string, x: number, y: number, entityId: string): void {
  getOrCreateOccupancy(mapId).set(tileKey(x, y), entityId);
}

function vacateTile(mapId: string, x: number, y: number): void {
  tileOccupancy.get(mapId)?.delete(tileKey(x, y));
}

/** O(1) — which entity (if any) occupies tile (x, y)? */
export function getEntityAt(mapId: string, x: number, y: number): string | undefined {
  return tileOccupancy.get(mapId)?.get(tileKey(x, y));
}

/** O(1) — is tile (x, y) occupied by any entity? */
export function isOccupied(mapId: string, x: number, y: number): boolean {
  return tileOccupancy.get(mapId)?.has(tileKey(x, y)) ?? false;
}

/** O(1) — is tile (x, y) occupied by an entity other than `excludeEntityId`? */
export function isOccupiedByOther(mapId: string, x: number, y: number, excludeEntityId: string): boolean {
  const eid = getEntityAt(mapId, x, y);
  return eid !== undefined && eid !== excludeEntityId;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Public queries
 * ══════════════════════════════════════════════════════════════════════ */

/** O(1) — look up a player by entity ID within a map. */
export function getPlayerById(mapId: string, entityId: string): PlayerEntry | undefined {
  return mapPlayers.get(mapId)?.get(entityId);
}

/** O(n) — all players in a map. Use only when you truly need the full list (snapshots, broadcasts). */
export function getPlayersInMap(mapId: string): PlayerEntry[] {
  const m = mapPlayers.get(mapId);
  if (!m) return [];
  return Array.from(m.values());
}

export function getAllMapIds(): string[] {
  return Array.from(mapPlayers.keys());
}

/** Find a player by entity id across all maps (admin assign, etc.). */
export function findPlayerEntryByEntityId(
  entityId: string,
): { mapId: string; entry: PlayerEntry } | undefined {
  for (const mapId of mapPlayers.keys()) {
    const p = mapPlayers.get(mapId)?.get(entityId);
    if (p) return { mapId, entry: p };
  }
  return undefined;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Player lifecycle
 * ══════════════════════════════════════════════════════════════════════ */

export function addPlayerToMap(player: PlayerEntry, log: Logger): void {
  const m = getOrCreatePlayerMap(player.mapId);
  m.set(player.entityId, player);
  occupyTile(player.mapId, player.position.x, player.position.y, player.entityId);

  const spawnMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "entity.spawn",
    payload: {
      entityId: player.entityId,
      name: player.name,
      mapId: player.mapId,
      position: { ...player.position },
      heading: player.heading,
      hp: player.hp,
      maxHp: player.maxHp,
    },
  };
  broadcastToMap(player.mapId, spawnMsg, log, player.entityId);
}

export function removePlayerFromMap(entityId: string, mapId: string, log: Logger): void {
  const m = mapPlayers.get(mapId);
  if (!m) return;

  const entry = m.get(entityId);
  if (entry) {
    vacateTile(mapId, entry.position.x, entry.position.y);
  }
  m.delete(entityId);

  const despawnMsg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "entity.despawn",
    payload: { entityId, mapId },
  };
  broadcastToMap(mapId, despawnMsg, log);

  if (m.size === 0) {
    mapPlayers.delete(mapId);
    tileOccupancy.delete(mapId);
  }
}

/* ══════════════════════════════════════════════════════════════════════
 *  Position updates — keeps PlayerEntry + occupancy in sync
 * ══════════════════════════════════════════════════════════════════════ */

/**
 * Atomically update a player's position in both the registry and the
 * occupancy grid. Call this instead of mutating entry.position directly.
 */
export function relocatePlayer(mapId: string, entityId: string, newPos: { x: number; y: number }): void {
  const entry = getPlayerById(mapId, entityId);
  if (!entry) return;
  vacateTile(mapId, entry.position.x, entry.position.y);
  entry.position = { ...newPos };
  occupyTile(mapId, newPos.x, newPos.y, entityId);
}

/* ══════════════════════════════════════════════════════════════════════
 *  Movement validation
 * ══════════════════════════════════════════════════════════════════════ */

/** Can the entity move to (x, y)? Checks bounds, blocked tiles, and occupancy. */
export function canMoveTo(mapId: string, x: number, y: number, excludeEntityId: string): boolean {
  const mapDef = getMapDefinition(mapId);
  if (!mapDef) return false;
  return isWalkable(mapDef, x, y) && !isOccupiedByOther(mapId, x, y, excludeEntityId);
}

/**
 * Validate a move attempt. Returns the resulting position and whether it was blocked.
 * Does NOT update any state — call relocatePlayer after a successful move.
 */
export function tryMove(
  mapId: string,
  entityId: string,
  currentPos: { x: number; y: number },
  targetX: number,
  targetY: number,
): { position: { x: number; y: number }; blocked: boolean } {
  if (canMoveTo(mapId, targetX, targetY, entityId)) {
    return { position: { x: targetX, y: targetY }, blocked: false };
  }
  return { position: { ...currentPos }, blocked: true };
}

/* ══════════════════════════════════════════════════════════════════════
 *  Spawn helpers
 * ══════════════════════════════════════════════════════════════════════ */

function isSpawnableTile(mapId: string, x: number, y: number): boolean {
  const mapDef = getMapDefinition(mapId);
  if (!mapDef) return false;
  return isWalkable(mapDef, x, y) && !isOccupied(mapId, x, y);
}

export function findFreeSpawnPosition(
  mapId: string,
  preferred: { x: number; y: number },
): { x: number; y: number } | null {
  if (isSpawnableTile(mapId, preferred.x, preferred.y)) return { ...preferred };

  for (let r = 1; r <= MAX_SPAWN_RADIUS; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const tx = preferred.x + dx;
        const ty = preferred.y + dy;
        if (isSpawnableTile(mapId, tx, ty)) return { x: tx, y: ty };
      }
    }
  }

  return null;
}

/* ══════════════════════════════════════════════════════════════════════
 *  Broadcasting
 * ══════════════════════════════════════════════════════════════════════ */

export function broadcastToMap(
  mapId: string,
  msg: ServerToClientMessage,
  log: Logger,
  excludeEntityId?: string,
): void {
  const m = mapPlayers.get(mapId);
  if (!m) return;
  for (const [eid, entry] of m) {
    if (eid === excludeEntityId) continue;
    sendServerMessage(entry.ws, log, msg);
  }
}

export function broadcastPositionToOthers(
  entityId: string,
  mapId: string,
  position: { x: number; y: number },
  heading: number,
  sequence: number,
  reason: "MOVE" | "CORRECTION" | "TELEPORT",
  log: Logger,
): void {
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "state.position",
    payload: {
      sequence,
      entityId,
      mapId,
      position: { ...position },
      heading,
      reason,
    },
  };
  broadcastToMap(mapId, msg, log, entityId);
}

export { getMapDefinition, type MapDefinition };
