import type { WebSocket } from "ws";
import type { Logger } from "pino";

/** Active in-game WebSockets — shared by mana regen loop and potion channel tick. */
export const activeConnections = new Map<WebSocket, Logger>();
