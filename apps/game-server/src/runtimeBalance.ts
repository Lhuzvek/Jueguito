/**
 * In-memory runtime combat/balance overrides (alpha). Lost on server restart.
 * Authoritative for server logic; admin WebSocket messages update this object.
 */
import {
  adminBalanceSnapshotSchema,
  CHANNEL_HEAL_HP_PER_TICK,
  CHANNEL_MANA_PER_TICK,
  DEV_ADMIN_ACCOUNT_ID,
  MANA_REGEN_AMOUNT,
  MANA_REGEN_TICK_MS,
  MELEE_COOLDOWN_MS,
  MELEE_DAMAGE,
  PLAYER_MAX_HP,
  PLAYER_MAX_MANA,
  POTION_CHANNEL_TICK_MS,
  POTION_GLOBAL_LOCK_MS,
  SPELL_REGISTRY,
  type AdminBalancePatch,
  type AdminBalanceSnapshot,
  type SpellDef,
} from "@ao-web/shared";
import { getRuntimeSpell } from "./runtimeSpells.js";

export { DEV_ADMIN_ACCOUNT_ID };

function defaultSnapshot(): AdminBalanceSnapshot {
  return {
    meleeDamage: MELEE_DAMAGE,
    meleeCooldownMs: MELEE_COOLDOWN_MS,
    potionGlobalLockMs: POTION_GLOBAL_LOCK_MS,
    channelTickMs: POTION_CHANNEL_TICK_MS,
    channelHealHpPerTick: CHANNEL_HEAL_HP_PER_TICK,
    channelManaPerTick: CHANNEL_MANA_PER_TICK,
    manaRegenAmount: MANA_REGEN_AMOUNT,
    manaRegenTickMs: MANA_REGEN_TICK_MS,
    playerMaxHp: PLAYER_MAX_HP,
    playerMaxMana: PLAYER_MAX_MANA,
    spellInmoManaCost: SPELL_REGISTRY.inmo.manaCost ?? 0,
    spellRayoHeladoManaCost: SPELL_REGISTRY.rayo_helado.manaCost ?? 0,
    spellRayoHeladoDamage: SPELL_REGISTRY.rayo_helado.damage ?? 0,
  };
}

let live = defaultSnapshot();

const afterPatchCallbacks: Array<() => void> = [];

/** Called from server bootstrap after all modules load (avoid import cycles). */
export function onBalancePatch(fn: () => void): void {
  afterPatchCallbacks.push(fn);
}

export function isAdminAccount(accountId: string | null | undefined): boolean {
  return accountId === DEV_ADMIN_ACCOUNT_ID;
}

export function getBalanceSnapshot(): AdminBalanceSnapshot {
  return { ...live };
}

export function resetBalance(): void {
  live = defaultSnapshot();
  for (const fn of afterPatchCallbacks) fn();
}

export function applyBalancePatch(patch: AdminBalancePatch): { ok: true } | { ok: false; message: string } {
  const merged = { ...live, ...patch };
  const r = adminBalanceSnapshotSchema.safeParse(merged);
  if (!r.success) return { ok: false, message: r.error.message };
  live = r.data;
  for (const fn of afterPatchCallbacks) fn();
  return { ok: true };
}

/* ── Typed getters for gameplay code ── */

export function getMeleeDamage(): number {
  return live.meleeDamage;
}

export function getMeleeCooldownMs(): number {
  return live.meleeCooldownMs;
}

export function getPotionGlobalLockMs(): number {
  return live.potionGlobalLockMs;
}

export function getChannelTickMs(): number {
  return live.channelTickMs;
}

export function getChannelHealHpPerTick(): number {
  return live.channelHealHpPerTick;
}

export function getChannelManaPerTick(): number {
  return live.channelManaPerTick;
}

export function getManaRegenAmount(): number {
  return live.manaRegenAmount;
}

export function getManaRegenTickMs(): number {
  return live.manaRegenTickMs;
}

export function getPlayerMaxHp(): number {
  return live.playerMaxHp;
}

export function getPlayerMaxMana(): number {
  return live.playerMaxMana;
}

/** Registry spell with runtime overrides for tunable spells (alpha admin). */
export function getSpellDefForExecution(spellId: string): SpellDef | undefined {
  const base = getRuntimeSpell(spellId);
  if (!base) return undefined;
  const out: SpellDef = { ...base };
  if (spellId === "inmo") out.manaCost = live.spellInmoManaCost;
  if (spellId === "rayo_helado") {
    out.manaCost = live.spellRayoHeladoManaCost;
    out.damage = live.spellRayoHeladoDamage;
  }
  return out;
}
