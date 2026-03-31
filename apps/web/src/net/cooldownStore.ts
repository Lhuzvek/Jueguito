import { RANGED_COOLDOWN_MS } from "@ao-web/shared";
import { getClientMeleeCooldownMs } from "./balanceClientStore";
import { getSpellDefClient } from "./spellCatalogStore";

let lastMeleeAt = 0;
let lastRangedAt = 0;

/** Returns false if still on melee CD (sync with server intent throttle). */
export function tryConsumeMeleeClientCooldown(): boolean {
  const now = performance.now();
  const cd = getClientMeleeCooldownMs();
  if (lastMeleeAt !== 0 && now - lastMeleeAt < cd) return false;
  lastMeleeAt = now;
  return true;
}

export function recordRanged(): void {
  lastRangedAt = performance.now();
}

/** 0 = just used, 1 = ready. */
export function getMeleeCooldownProgress(): number {
  if (lastMeleeAt === 0) return 1;
  return Math.min(1, (performance.now() - lastMeleeAt) / getClientMeleeCooldownMs());
}

/** 0 = just used, 1 = ready. */
export function getRangedCooldownProgress(): number {
  if (lastRangedAt === 0) return 1;
  return Math.min(1, (performance.now() - lastRangedAt) / RANGED_COOLDOWN_MS);
}

/* ── Spell cooldowns ── */

const spellLastUsed = new Map<string, number>();

export function recordSpellCast(spellId: string): void {
  spellLastUsed.set(spellId, performance.now());
}

/** 0 = just used, 1 = ready. */
export function getSpellCooldownProgress(spellId: string): number {
  const last = spellLastUsed.get(spellId);
  if (last === undefined) return 1;
  const def = getSpellDefClient(spellId);
  if (!def) return 1;
  return Math.min(1, (performance.now() - last) / def.cooldownMs);
}

export function resetCooldowns(): void {
  lastMeleeAt = 0;
  lastRangedAt = 0;
  spellLastUsed.clear();
}
