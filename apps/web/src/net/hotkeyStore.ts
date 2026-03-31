import { SKILL_BAR_KEYS, SKILL_BAR_SLOT_COUNT } from "@ao-web/shared";

const STORAGE_KEY = "ao-web-skillbar-hotkeys-v1";

function defaultKeys(): string[] {
  return [...SKILL_BAR_KEYS];
}

let keys: string[] = defaultKeys();
const listeners = new Set<() => void>();

function load(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== SKILL_BAR_SLOT_COUNT) return;
    const next: string[] = [];
    for (let i = 0; i < SKILL_BAR_SLOT_COUNT; i++) {
      const k = parsed[i];
      if (typeof k !== "string" || k.length < 1 || k.length > 8) return;
      next.push(k);
    }
    keys = next;
  } catch {
    /* ignore */
  }
}

function save(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    /* ignore */
  }
}

function notify(): void {
  for (const fn of listeners) fn();
}

load();

export function subscribeHotkeys(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getHotkeyLabels(): readonly string[] {
  return keys;
}

export function setHotkeyForSlot(slotIndex: number, key: string): void {
  if (slotIndex < 0 || slotIndex >= SKILL_BAR_SLOT_COUNT) return;
  const k = key.trim();
  if (k.length < 1 || k.length > 8) return;
  keys[slotIndex] = k;
  save();
  notify();
}

/** Match physical key to a slot (for arming spells). */
export function getSlotIndexFromKeydown(e: KeyboardEvent): number {
  if (e.repeat) return -1;
  for (let i = 0; i < keys.length; i++) {
    const bound = keys[i]!;
    if (e.key === bound) return i;
    if (bound.length === 1 && /[0-9]/.test(bound) && e.code === `Digit${bound}`) return i;
    if (bound.length === 1 && e.key.length === 1 && e.key.toLowerCase() === bound.toLowerCase()) return i;
  }
  return -1;
}

export function resetHotkeysToDefaults(): void {
  keys = defaultKeys();
  save();
  notify();
}
