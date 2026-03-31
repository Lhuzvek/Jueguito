/**
 * Ephemeral spell VFX events (client-only). Network layer emits; GameScene consumes.
 */

export interface GroundSpellVfxEvent {
  spellId: string;
  centerTile: { x: number; y: number };
}

type Listener = (e: GroundSpellVfxEvent) => void;

const listeners = new Set<Listener>();

export function emitGroundSpellVfx(e: GroundSpellVfxEvent): void {
  for (const fn of listeners) fn(e);
}

export function subscribeGroundSpellVfx(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
