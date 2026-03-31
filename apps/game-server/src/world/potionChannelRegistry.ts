/**
 * Hook for the shared 100ms gameplay tick (see statusEffects.effectTick).
 * Registered once from ws/handler to avoid importing WebSocket maps into world/.
 */

export type PotionChannelTickFn = (now: number) => void;

let handler: PotionChannelTickFn | null = null;

export function setPotionChannelTickHandler(fn: PotionChannelTickFn | null): void {
  handler = fn;
}

export function runPotionChannelTick(now: number): void {
  handler?.(now);
}
