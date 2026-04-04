import { SCHEMA_VERSION, type AdminDebugLogCategory, type ServerToClientMessage } from "@ao-web/shared";
import { activeConnections } from "./activeConnections.js";
import { getState } from "./session.js";
import { sendServerMessage } from "./send.js";

/**
 * Envía un evento de debug solo a sockets admin autenticados.
 * No persiste; el cliente acota la lista en memoria.
 */
export function broadcastAdminDebugLog(
  category: AdminDebugLogCategory,
  message: string,
  detail?: string,
): void {
  const payload = {
    category,
    message,
    ...(detail !== undefined && detail !== "" ? { detail } : {}),
    timestamp: new Date().toISOString(),
  };
  const msg: ServerToClientMessage = {
    schemaVersion: SCHEMA_VERSION,
    type: "admin.debug.log",
    payload,
  };
  for (const [ws, log] of activeConnections) {
    if (getState(ws).accountRole !== "admin") continue;
    sendServerMessage(ws, log, msg);
  }
}
