import type { AdminClassesResponsePayload } from "@ao-web/shared";

let last: AdminClassesResponsePayload | null = null;
const listeners = new Set<(msg: AdminClassesResponsePayload) => void>();

export function subscribeAdminClassesResponse(fn: (msg: AdminClassesResponsePayload) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitAdminClassesResponse(msg: AdminClassesResponsePayload): void {
  last = msg;
  for (const fn of listeners) fn(msg);
}

export function getLastAdminClassesResponse(): AdminClassesResponsePayload | null {
  return last;
}

export function resetAdminClassesClient(): void {
  last = null;
}
