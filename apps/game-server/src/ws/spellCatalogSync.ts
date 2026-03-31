import type { WebSocket } from "ws";
import type { Logger } from "pino";
import { SCHEMA_VERSION, type ServerToClientMessage } from "@ao-web/shared";
import { stripDisallowedSpellsFromAllClasses } from "../runtimeClasses.js";
import { listRuntimeSpellsSorted, validRuntimeSpellIdSet } from "../runtimeSpells.js";
import { syncSpellLoadoutsAfterClassSpellAllowanceChange } from "../world/vitalsSync.js";
import { sendServerMessage } from "./send.js";
import { activeConnections } from "./activeConnections.js";
import { getState } from "./session.js";

export function buildSpellCatalogSyncMessage(): ServerToClientMessage {
  return {
    schemaVersion: SCHEMA_VERSION,
    type: "spell.catalog.sync",
    payload: { spells: listRuntimeSpellsSorted() },
  };
}

export function sendSpellCatalogSyncToSocket(ws: WebSocket, log: Logger): void {
  sendServerMessage(ws, log, buildSpellCatalogSyncMessage());
}

/** Todos los jugadores en partida reciben el catálogo actualizado (admin CRUD / reset). */
export function broadcastSpellCatalogSyncToAllInGame(log: Logger): void {
  const msg = buildSpellCatalogSyncMessage();
  for (const [ws, lg] of activeConnections) {
    if (getState(ws).phase === "in_game") {
      sendServerMessage(ws, lg, msg);
    }
  }
}

/** Tras CRUD de hechizos: clases, barras y clientes alineados. */
export function reconcileWorldAfterSpellRegistryChange(log: Logger): void {
  stripDisallowedSpellsFromAllClasses(validRuntimeSpellIdSet());
  syncSpellLoadoutsAfterClassSpellAllowanceChange(log, null);
  broadcastSpellCatalogSyncToAllInGame(log);
}
