import type { WebSocket } from "ws";
import type { Logger } from "pino";
import type { ServerToClientMessage } from "@ao-web/shared";

export function sendServerMessage(ws: WebSocket, log: Logger, msg: ServerToClientMessage): void {
  if (ws.readyState !== ws.OPEN) {
    log.warn("intento de enviar con socket no abierto");
    return;
  }
  const line = JSON.stringify(msg);
  ws.send(line);
  log.debug({ out: msg.type, correlationId: "correlationId" in msg ? msg.correlationId : undefined }, "ws out");
}
