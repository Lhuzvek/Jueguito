import type { ZodError } from "zod";
import {
  clientToServerMessageSchema,
  serverToClientMessageSchema,
  type ClientToServerMessage,
  type ServerToClientMessage,
} from "./protocol/v0/messages.js";

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ZodError; raw: unknown };

/**
 * Valida un mensaje enviado por el cliente (el servidor lo recibe).
 * Usar en game-server al recibir texto JSON por WebSocket.
 */
export function safeParseClientToServerMessage(raw: unknown): ParseResult<ClientToServerMessage> {
  const r = clientToServerMessageSchema.safeParse(raw);
  if (r.success) return { ok: true, data: r.data };
  return { ok: false, error: r.error, raw };
}

/**
 * Valida un mensaje enviado por el servidor (el cliente lo recibe).
 * Usar en apps/web al recibir por WebSocket.
 */
export function safeParseServerToClientMessage(raw: unknown): ParseResult<ServerToClientMessage> {
  const r = serverToClientMessageSchema.safeParse(raw);
  if (r.success) return { ok: true, data: r.data };
  return { ok: false, error: r.error, raw };
}

export function parseJsonText(jsonText: string): unknown {
  return JSON.parse(jsonText) as unknown;
}
