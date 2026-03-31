import type { AdminDebugLogPayload } from "@ao-web/shared";

const MAX_LINES = 200;

let lines: AdminDebugLogPayload[] = [];
const subs = new Set<() => void>();

export function pushAdminDebugLog(entry: AdminDebugLogPayload): void {
  lines = [entry, ...lines].slice(0, MAX_LINES);
  for (const s of subs) s();
}

export function getAdminDebugLogs(): readonly AdminDebugLogPayload[] {
  return lines;
}

export function subscribeAdminDebugLog(cb: () => void): () => void {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

export function clearAdminDebugLogs(): void {
  lines = [];
  for (const s of subs) s();
}
