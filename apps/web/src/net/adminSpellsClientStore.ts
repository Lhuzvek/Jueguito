import type { AdminSpellsResponsePayload } from "@ao-web/shared";

let last: AdminSpellsResponsePayload | null = null;
const listeners = new Set<(msg: AdminSpellsResponsePayload) => void>();

export function subscribeAdminSpellsResponse(fn: (msg: AdminSpellsResponsePayload) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitAdminSpellsResponse(msg: AdminSpellsResponsePayload): void {
  last = msg;
  for (const fn of listeners) fn(msg);
}

export function getLastAdminSpellsResponse(): AdminSpellsResponsePayload | null {
  return last;
}

export function resetAdminSpellsClient(): void {
  last = null;
}
