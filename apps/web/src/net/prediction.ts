/**
 * Prediction module — conservative approach.
 *
 * Position prediction is DISABLED because the server's step-based model
 * (direction buffering, 1 step per MOVE_STEP_MS) doesn't align with
 * "1 intent = 1 predicted step". This mismatch caused backsteps on
 * direction changes.
 *
 * Instead we:
 *  - Update heading instantly for visual responsiveness.
 *  - Rely on server-confirmed positions + selfInterp visual smoothing
 *    in GameScene for fluid movement (latency ≈ RTT only).
 */
import { entityStore } from "./entityStore";

type Direction = "NORTH" | "EAST" | "SOUTH" | "WEST";

const HEADING: Record<Direction, number> = {
  NORTH: 0, EAST: 1, SOUTH: 2, WEST: 3,
};

let selfEntityId: string | null = null;

type PendingListener = (count: number) => void;
const listeners = new Set<PendingListener>();

function notifyPending(): void {
  for (const fn of listeners) fn(0);
}

export function subscribePendingCount(fn: PendingListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getPendingCount(): number {
  return 0;
}

export function initPrediction(
  entityId: string,
  _width: number,
  _height: number,
  _blockedTiles: Set<string>,
): void {
  selfEntityId = entityId;
}

export function resetPrediction(): void {
  selfEntityId = null;
  notifyPending();
}

/**
 * Applies heading change immediately for visual feedback.
 * Position is NOT predicted — server authority + visual interpolation
 * provides smooth movement without backstep risk.
 */
export function applyPrediction(_sequence: number, direction: Direction): void {
  if (!selfEntityId) return;
  const self = entityStore.get(selfEntityId);
  if (!self) return;
  entityStore.updatePosition(selfEntityId, self.position, HEADING[direction]);
}

/**
 * Applies the server's authoritative position directly.
 * The selfInterp system in GameScene handles smooth visual transitions.
 */
export function reconcile(
  _serverSequence: number,
  serverPosition: { x: number; y: number },
  serverHeading: number,
): void {
  if (!selfEntityId) return;
  entityStore.updatePosition(selfEntityId, serverPosition, serverHeading);
  notifyPending();
}
