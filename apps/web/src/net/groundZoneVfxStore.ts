/**
 * Server-driven temporary ground zone spawns (`ground.zone.spawn`) — GameScene consumes for VFX.
 */

import type { GroundZoneSpawnPayload } from "@ao-web/shared";

type Listener = (e: GroundZoneSpawnPayload) => void;

const listeners = new Set<Listener>();

export function emitGroundZoneSpawn(e: GroundZoneSpawnPayload): void {
  for (const fn of listeners) fn(e);
}

export function subscribeGroundZoneSpawn(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
