/**
 * Skill bar slots: equip subset of class-allowed spells. Server validates all mutations.
 */
import { z } from "zod";
import { SKILL_BAR_SLOT_COUNT } from "./spells.js";

export const equippedSpellSlotEntrySchema = z.union([z.string().min(1), z.null()]);

export const equippedSpellSlotsSchema = z.array(equippedSpellSlotEntrySchema).length(SKILL_BAR_SLOT_COUNT);

export type EquippedSpellSlots = z.infer<typeof equippedSpellSlotsSchema>;

export function defaultEquippedSpellSlots(allowedSpellIds: readonly string[]): EquippedSpellSlots {
  const out: (string | null)[] = Array.from({ length: SKILL_BAR_SLOT_COUNT }, () => null);
  const n = Math.min(SKILL_BAR_SLOT_COUNT, allowedSpellIds.length);
  for (let i = 0; i < n; i++) {
    const id = allowedSpellIds[i];
    out[i] = id ?? null;
  }
  return out as EquippedSpellSlots;
}

export function sanitizeEquippedSpellSlots(
  slots: readonly (string | null)[],
  allowedSpellIds: readonly string[],
): EquippedSpellSlots {
  const allowed = new Set(allowedSpellIds);
  const next = [...slots];
  while (next.length < SKILL_BAR_SLOT_COUNT) next.push(null);
  const trimmed = next.slice(0, SKILL_BAR_SLOT_COUNT);
  return trimmed.map((s) => (s !== null && allowed.has(s) ? s : null)) as EquippedSpellSlots;
}

export function validateSpellLoadout(
  slots: readonly (string | null)[],
  allowedSpellIds: readonly string[],
): boolean {
  const parsed = equippedSpellSlotsSchema.safeParse(slots);
  if (!parsed.success) return false;
  const allowed = new Set(allowedSpellIds);
  for (const s of parsed.data) {
    if (s !== null && !allowed.has(s)) return false;
  }
  return true;
}
