import type { EquippedSpellSlots } from "@ao-web/shared";

let allowedSpellIds: string[] = [];
let equippedSpellSlots: EquippedSpellSlots | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const fn of listeners) fn();
}

export function subscribeSpellLoadout(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setSpellLoadoutFromSpawn(allowed: string[], equipped: EquippedSpellSlots): void {
  allowedSpellIds = [...allowed];
  equippedSpellSlots = equipped;
  notify();
}

export function applySpellLoadoutSync(allowed: string[], equipped: EquippedSpellSlots): void {
  allowedSpellIds = [...allowed];
  equippedSpellSlots = equipped;
  notify();
}

export function getAllowedSpellIds(): string[] {
  return allowedSpellIds;
}

export function getEquippedSpellSlots(): EquippedSpellSlots | null {
  return equippedSpellSlots;
}

export function resetSpellLoadoutStore(): void {
  allowedSpellIds = [];
  equippedSpellSlots = null;
  notify();
}
