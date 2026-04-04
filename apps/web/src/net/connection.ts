import {
  parseJsonText,
  safeParseServerToClientMessage,
  SCHEMA_VERSION,
  CHAT_MAX_LENGTH,
  type AdminBalanceRequestPayload,
  type AdminClassesRequestPayload,
  type AdminSpellsRequestPayload,
  type PlayerClassCatalogEntry,
  type EquippedSpellSlots,
  type ServerToClientMessage,
} from "@ao-web/shared";
import { CHAT_BUBBLE_DURATION_MS } from "../config/gameplay";
import { chatStore } from "./chatStore";
import { entityStore } from "./entityStore";
import { manaStore } from "./manaStore";
import { emitGroundSpellVfx } from "./spellVfxStore";
import { emitGroundZoneSpawn } from "./groundZoneVfxStore";
import { emitAdminBalanceResponse, resetAdminBalanceClient } from "./balanceClientStore";
import { emitAdminClassesResponse, resetAdminClassesClient } from "./adminClassesClientStore";
import { clearAdminDebugLogs, pushAdminDebugLog } from "./adminDebugLogStore";
import { emitAdminSpellsResponse, resetAdminSpellsClient } from "./adminSpellsClientStore";
import { getSpellDefClient, resetSpellCatalogClient, setSpellCatalogFromServer } from "./spellCatalogStore";
import { tryConsumeMeleeClientCooldown, recordRanged, resetCooldowns } from "./cooldownStore";
import { getCanUseRanged, resetClassSession, setClassFromSpawn } from "./classSessionStore";
import { applyPrediction, initPrediction, reconcile, resetPrediction } from "./prediction";
import { applySpellLoadoutSync, resetSpellLoadoutStore, setSpellLoadoutFromSpawn } from "./spellLoadoutStore";
import type { ConnState, GameSessionInfo } from "./types";

export type LogFn = (line: string) => void;
export type ConnStateChange = (s: ConnState) => void;
export type SessionChange = (info: GameSessionInfo | null) => void;
export type SequenceChange = (sent: number, confirmed: number) => void;
export type ReasonChange = (reason: string) => void;

export interface ConnectionCallbacks {
  onLog: LogFn;
  onConnState: ConnStateChange;
  onSession: SessionChange;
  onSequence: SequenceChange;
  onReason: ReasonChange;
  /** JWT `sub` (accountId) after REST login — used for admin UI gating. */
  onAccountId?: (accountId: string | null) => void;
  onAccountRole?: (role: "player" | "admin" | null) => void;
  /** Runtime class catalog from `session.connected` (login UI). */
  onClassCatalog?: (rows: PlayerClassCatalogEntry[]) => void;
  /** Self class changed at runtime (admin assign / class definition update). */
  onSelfClassUpdate?: (p: { classId: string; className: string; canUseRanged: boolean }) => void;
}

let ws: WebSocket | null = null;
let sequenceSent = 0;
let sequenceConfirmed = -1;
let selfEntityId: string | null = null;
let currentSessionId: string | null = null;
let currentMapId: string | null = null;
let callbacks: ConnectionCallbacks | null = null;
/** Same as JWT `sub` from login — not secret, used only for client UI gating. */
let loggedInAccountId: string | null = null;
let loggedInAccountRole: "player" | "admin" | null = null;
/** Character chosen before `game.enter`. */
let pendingEnterCharacterId: string | null = null;

export function getLoggedInAccountId(): string | null {
  return loggedInAccountId;
}

export function getLoggedInAccountRole(): "player" | "admin" | null {
  return loggedInAccountRole;
}

function decodeJwtClaims(token: string): { sub: string | null; role: "player" | "admin" | null } {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return { sub: null, role: null };
    let b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const json = atob(b64);
    const payload = JSON.parse(json) as { sub?: unknown; role?: unknown };
    return {
      sub: typeof payload.sub === "string" ? payload.sub : null,
      role: payload.role === "admin" || payload.role === "player" ? payload.role : null,
    };
  } catch {
    return { sub: null, role: null };
  }
}

function log(s: string): void {
  callbacks?.onLog(s);
}

function sendAdminBalanceRequestPayload(payload: AdminBalanceRequestPayload): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      type: "admin.balance.request" as const,
      correlationId: crypto.randomUUID(),
      payload,
    }),
  );
}

/** Admin-only: balance get / patch / reset (server rejects if not admin). */
export function sendAdminBalanceRequest(payload: AdminBalanceRequestPayload): void {
  sendAdminBalanceRequestPayload(payload);
}

function sendAdminClassesRequestPayload(payload: AdminClassesRequestPayload): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      type: "admin.classes.request" as const,
      correlationId: crypto.randomUUID(),
      payload,
    }),
  );
}

export function sendAdminClassesRequest(payload: AdminClassesRequestPayload): void {
  sendAdminClassesRequestPayload(payload);
}

function sendAdminSpellsRequestPayload(payload: AdminSpellsRequestPayload): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      type: "admin.spells.request" as const,
      correlationId: crypto.randomUUID(),
      payload,
    }),
  );
}

/** Admin-only: CRUD hechizos runtime (servidor rechaza si no es admin). */
export function sendAdminSpellsRequest(payload: AdminSpellsRequestPayload): void {
  sendAdminSpellsRequestPayload(payload);
}

function handleMessage(msg: ServerToClientMessage): void {
  switch (msg.type) {
    case "session.connected": {
      currentSessionId = msg.payload.sessionId;
      log(`session.connected → sessionId=${msg.payload.sessionId}`);
      callbacks?.onConnState("authenticated");

      const cat = msg.payload.playerClassCatalog;
      if (cat && cat.length > 0) {
        callbacks?.onClassCatalog?.(cat);
      }

      const characterId = pendingEnterCharacterId;
      if (!characterId) {
        callbacks?.onConnState("error");
        log("Error: no se seleccionó personaje");
        ws?.close();
        break;
      }
      const cid = crypto.randomUUID();
      ws?.send(JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        type: "game.enter" as const,
        correlationId: cid,
        payload: { characterId },
      }));
      log(`→ game.enter (${characterId})`);
      break;
    }

    case "game.spawn": {
      const { self, snapshot, mapId, mapWidth, mapHeight, blockedTiles, mapGroundZones } = msg.payload;
      selfEntityId = self.entityId;
      entityStore.clear();
      entityStore.setSelf(self.entityId, "Yo", self.position, self.heading, self.hp, self.maxHp);

      for (const p of snapshot.players) {
        entityStore.addRemote(p.entityId, p.name, p.position, p.heading, p.hp, p.maxHp);
      }

      const blockedSet = new Set<string>();
      for (let i = 0; i < blockedTiles.length; i += 2) {
        blockedSet.add(`${blockedTiles[i]},${blockedTiles[i + 1]}`);
      }

      initPrediction(self.entityId, mapWidth, mapHeight, blockedSet);
      manaStore.set(self.mana, self.maxMana);
      setClassFromSpawn({
        classId: self.classId,
        className: self.className,
        canUseRanged: self.canUseRanged,
      });
      setSpellLoadoutFromSpawn(self.allowedSpellIds, self.equippedSpellSlots);

      callbacks?.onConnState("in_game");
      currentMapId = mapId;
      callbacks?.onSession({
        sessionId: currentSessionId ?? "",
        characterId: selfEntityId ?? "",
        selfEntityId: self.entityId,
        mapId,
        mapWidth,
        mapHeight,
        blockedTiles: blockedSet,
        mapGroundZones: mapGroundZones ?? [],
        classId: self.classId,
        className: self.className,
        canUseRanged: self.canUseRanged,
      });
      log(`game.spawn → mapa=${mapId} pos=(${self.position.x},${self.position.y}) blocked=${blockedSet.size} otros=${snapshot.players.length}`);
      if (loggedInAccountRole === "admin") {
        sendAdminBalanceRequestPayload({ action: "get" });
        sendAdminClassesRequestPayload({ action: "list" });
        sendAdminSpellsRequestPayload({ action: "list" });
      }
      break;
    }

    case "entity.spawn": {
      const { entityId, name, position, heading, hp, maxHp } = msg.payload;
      if (entityId !== selfEntityId) {
        entityStore.addRemote(entityId, name, position, heading, hp, maxHp);
        log(`entity.spawn → ${name} (${entityId.slice(0, 8)})`);
      }
      break;
    }

    case "entity.despawn": {
      const { entityId } = msg.payload;
      if (entityId !== selfEntityId) {
        entityStore.remove(entityId);
        log(`entity.despawn → ${entityId.slice(0, 8)}`);
      }
      break;
    }

    case "state.position": {
      const { entityId, position, heading, sequence, reason } = msg.payload;
      if (entityId === selfEntityId) {
        reconcile(sequence, position, heading);
        sequenceConfirmed = sequence;
        callbacks?.onSequence(sequenceSent, sequenceConfirmed);
        callbacks?.onReason(reason);
        if (reason === "CORRECTION") {
          entityStore.triggerBump(entityId, heading);
        }
      } else {
        entityStore.updatePosition(entityId, position, heading);
        if (reason === "CORRECTION") {
          entityStore.triggerBump(entityId, heading);
        }
      }
      break;
    }

    case "chat.message": {
      chatStore.push({
        entityId: msg.payload.entityId,
        name: msg.payload.name,
        text: msg.payload.text,
        timestamp: msg.payload.timestamp,
        isSelf: msg.payload.entityId === selfEntityId,
      });
      entityStore.setChatBubble(msg.payload.entityId, msg.payload.text, CHAT_BUBBLE_DURATION_MS);
      break;
    }

    case "combat.hit": {
      const { targetEntityId, kind, damage } = msg.payload;
      entityStore.triggerHit(targetEntityId, damage, kind as "melee" | "ranged" | "spell");
      log(`combat.hit [${kind}] → target=${targetEntityId.slice(0, 8)} dmg=${damage}`);
      break;
    }

    case "state.hp": {
      const { entityId, hp, maxHp } = msg.payload;
      entityStore.updateHp(entityId, hp, maxHp);
      break;
    }

    case "state.mana": {
      const { mana, maxMana } = msg.payload;
      manaStore.set(mana, maxMana);
      break;
    }

    case "state.class": {
      const { entityId, classId, className, canUseRanged } = msg.payload;
      if (entityId === selfEntityId) {
        setClassFromSpawn({ classId, className, canUseRanged });
        callbacks?.onSelfClassUpdate?.({ classId, className, canUseRanged });
      }
      log(`state.class → self class=${className} (${classId})`);
      break;
    }

    case "spell.loadout.sync": {
      applySpellLoadoutSync(msg.payload.allowedSpellIds, msg.payload.equippedSpellSlots);
      log("spell.loadout.sync");
      break;
    }

    case "entity.death": {
      const { entityId, killerEntityId } = msg.payload;
      entityStore.setDead(entityId);
      log(`entity.death → ${entityId.slice(0, 8)} killed by ${killerEntityId.slice(0, 8)}`);
      break;
    }

    case "entity.respawn": {
      const { entityId, position, heading, hp, maxHp } = msg.payload;
      entityStore.respawn(entityId, position, heading, hp, maxHp);
      log(`entity.respawn → ${entityId.slice(0, 8)} at (${position.x},${position.y})`);
      break;
    }

    case "spell.effect": {
      const { casterEntityId, spellId, targetEntityId, targetPosition } = msg.payload;
      log(`spell.effect → ${spellId} by ${casterEntityId.slice(0, 8)}${targetEntityId ? ` on ${targetEntityId.slice(0, 8)}` : ""}`);
      if (targetPosition) {
        const def = getSpellDefClient(spellId);
        if (
          def?.targetType === "ground" &&
          !def.spawnsPersistentGroundEffectId
        ) {
          emitGroundSpellVfx({
            spellId,
            centerTile: { x: targetPosition.x, y: targetPosition.y },
          });
        }
      }
      break;
    }

    case "ground.zone.spawn": {
      if (msg.payload.mapId !== currentMapId) break;
      emitGroundZoneSpawn(msg.payload);
      log(
        `ground.zone.spawn → ${msg.payload.effectId} @ (${msg.payload.center.x},${msg.payload.center.y}) until ${msg.payload.expiresAt}`,
      );
      break;
    }

    case "status.apply": {
      const { entityId, statusId } = msg.payload;
      entityStore.addStatus(entityId, statusId);
      log(`status.apply → ${statusId} on ${entityId.slice(0, 8)}`);
      break;
    }

    case "status.remove": {
      const { entityId, statusId } = msg.payload;
      entityStore.removeStatus(entityId, statusId);
      log(`status.remove → ${statusId} from ${entityId.slice(0, 8)}`);
      break;
    }

    case "player.stats": {
      const { entityId, killStreak, xpMultiplier } = msg.payload;
      entityStore.updateStats(entityId, killStreak, xpMultiplier);
      log(`player.stats → ${entityId.slice(0, 8)} streak=${killStreak} xp=x${xpMultiplier}`);
      break;
    }

    case "net.pong": {
      log(`net.pong @ ${msg.payload.serverTime}`);
      break;
    }

    case "error.auth":
    case "error.generic":
    case "error.protocol": {
      log(`ERROR ${msg.type}: ${JSON.stringify(msg.payload)}`);
      break;
    }

    case "admin.balance.response": {
      emitAdminBalanceResponse(msg.payload);
      log(`admin.balance.response → ok=${msg.payload.ok}`);
      break;
    }

    case "admin.classes.response": {
      emitAdminClassesResponse(msg.payload);
      log(`admin.classes.response → ok=${msg.payload.ok}`);
      break;
    }

    case "spell.catalog.sync": {
      setSpellCatalogFromServer(msg.payload.spells);
      log(`spell.catalog.sync → ${msg.payload.spells.length} hechizos`);
      break;
    }

    case "admin.spells.response": {
      emitAdminSpellsResponse(msg.payload);
      log(`admin.spells.response → ok=${msg.payload.ok}`);
      break;
    }

    case "admin.debug.log": {
      if (loggedInAccountRole === "admin") {
        pushAdminDebugLog(msg.payload);
      }
      break;
    }

    default: {
      const _x: never = msg;
      return _x;
    }
  }
}

export function sendChat(text: string): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > CHAT_MAX_LENGTH) return;
  ws.send(JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    type: "chat.send" as const,
    correlationId: crypto.randomUUID(),
    payload: { text: trimmed },
  }));
}

export function sendMeleeIntent(): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  if (!tryConsumeMeleeClientCooldown()) return;
  ws.send(JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    type: "melee.intent" as const,
    correlationId: crypto.randomUUID(),
    payload: {},
  }));
}

export function sendRangedIntent(targetEntityId: string): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  if (!getCanUseRanged()) return;
  recordRanged();
  ws.send(JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    type: "ranged.intent" as const,
    correlationId: crypto.randomUUID(),
    payload: { targetEntityId },
  }));
}

export function sendPotionChannel(healingHeld: boolean, manaHeld: boolean): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    type: "potion.channel" as const,
    correlationId: crypto.randomUUID(),
    payload: { healingHeld, manaHeld },
  }));
}

export function sendSpellLoadoutSet(slots: EquippedSpellSlots): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      type: "spell.loadout.request" as const,
      correlationId: crypto.randomUUID(),
      payload: { slots },
    }),
  );
}

export function sendSpellCast(spellId: string, targetEntityId?: string, targetPosition?: { x: number; y: number }): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    type: "spell.cast" as const,
    correlationId: crypto.randomUUID(),
    payload: {
      spellId,
      ...(targetEntityId ? { targetEntityId } : {}),
      ...(targetPosition ? { targetPosition } : {}),
    },
  }));
}

export function sendMoveIntent(direction: "NORTH" | "EAST" | "SOUTH" | "WEST"): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  sequenceSent++;
  const seq = sequenceSent;
  const msg = {
    schemaVersion: SCHEMA_VERSION,
    type: "move.intent" as const,
    correlationId: crypto.randomUUID(),
    payload: { sequence: seq, direction, intent: "WALK" as const },
  };
  ws.send(JSON.stringify(msg));
  applyPrediction(seq, direction);
  callbacks?.onSequence(sequenceSent, sequenceConfirmed);
}

export interface AuthAccountDto {
  id: string;
  username: string;
  role: "player" | "admin";
}

export interface AuthResponseDto {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  account: AuthAccountDto;
}

export interface CharacterListItem {
  id: string;
  name: string;
  classId: string;
  createdAt: string;
}

export async function registerAccount(apiUrl: string, username: string, password: string): Promise<AuthResponseDto> {
  const res = await fetch(`${apiUrl}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as AuthResponseDto;
}

export async function loginAccount(apiUrl: string, username: string, password: string): Promise<AuthResponseDto> {
  const res = await fetch(`${apiUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as AuthResponseDto;
}

export async function listCharacters(apiUrl: string, accessToken: string): Promise<CharacterListItem[]> {
  const res = await fetch(`${apiUrl}/api/v1/characters`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message ?? `HTTP ${res.status}`);
  }
  const data = (await res.json()) as { characters: CharacterListItem[] };
  return data.characters;
}

export async function createCharacter(
  apiUrl: string,
  accessToken: string,
  name: string,
  classId: string,
): Promise<CharacterListItem> {
  const res = await fetch(`${apiUrl}/api/v1/characters`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ name, classId }),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message ?? `HTTP ${res.status}`);
  }
  const data = (await res.json()) as { character: CharacterListItem };
  return data.character;
}

export function connectWithToken(
  wsUrl: string,
  accessToken: string,
  characterId: string,
  cbs: ConnectionCallbacks,
): void {
  callbacks = cbs;
  pendingEnterCharacterId = characterId;
  sequenceSent = 0;
  sequenceConfirmed = -1;
  selfEntityId = null;
  currentSessionId = null;
  entityStore.clear();
  chatStore.clear();
  resetPrediction();

  cbs.onConnState("connecting");

  const claims = decodeJwtClaims(accessToken);
  loggedInAccountId = claims.sub;
  loggedInAccountRole = claims.role;
  callbacks?.onAccountId?.(loggedInAccountId);
  callbacks?.onAccountRole?.(loggedInAccountRole);

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    log(`WebSocket abierto → ${wsUrl}`);
    ws!.send(JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      type: "session.connect" as const,
      correlationId: crypto.randomUUID(),
      payload: { accessToken, clientBuild: "web-dev" },
    }));
    log("→ session.connect");
  };

  ws.onmessage = (ev) => {
    let raw: unknown;
    try { raw = parseJsonText(ev.data as string); } catch {
      log("Error: respuesta no es JSON");
      return;
    }
    const parsed = safeParseServerToClientMessage(raw);
    if (!parsed.ok) {
      log(`Mensaje inválido: ${JSON.stringify(parsed.error.flatten())}`);
      return;
    }
    handleMessage(parsed.data);
  };

  ws.onerror = () => {
    cbs.onConnState("error");
    log("WebSocket error");
  };

  ws.onclose = () => {
    cbs.onConnState("closed");
    log("WebSocket cerrado");
  };
}

export function disconnect(): void {
  if (ws) {
    ws.close();
    ws = null;
  }
  entityStore.clear();
  chatStore.clear();
  manaStore.reset();
  resetPrediction();
  resetCooldowns();
  resetAdminBalanceClient();
  resetAdminClassesClient();
  resetAdminSpellsClient();
  resetSpellCatalogClient();
  clearAdminDebugLogs();
  resetSpellLoadoutStore();
  resetClassSession();
  loggedInAccountId = null;
  loggedInAccountRole = null;
  pendingEnterCharacterId = null;
  callbacks?.onAccountId?.(null);
  callbacks?.onAccountRole?.(null);
  selfEntityId = null;
  currentSessionId = null;
  currentMapId = null;
}
