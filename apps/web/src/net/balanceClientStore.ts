import { MELEE_COOLDOWN_MS, type AdminBalanceResponsePayload, type AdminBalanceSnapshot } from "@ao-web/shared";

let snapshot: AdminBalanceSnapshot | null = null;

const listeners = new Set<(msg: AdminBalanceResponsePayload) => void>();

/** Server snapshot after a successful get/patch/reset — used to align client melee cadence with server. */
export function setAdminBalanceSnapshot(s: AdminBalanceSnapshot | null): void {
  snapshot = s;
}

export function getAdminBalanceSnapshot(): AdminBalanceSnapshot | null {
  return snapshot;
}

export function getClientMeleeCooldownMs(): number {
  return snapshot?.meleeCooldownMs ?? MELEE_COOLDOWN_MS;
}

export function subscribeAdminBalanceResponse(fn: (msg: AdminBalanceResponsePayload) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitAdminBalanceResponse(msg: AdminBalanceResponsePayload): void {
  if (msg.ok) setAdminBalanceSnapshot(msg.config);
  for (const fn of listeners) fn(msg);
}

export function resetAdminBalanceClient(): void {
  snapshot = null;
}
