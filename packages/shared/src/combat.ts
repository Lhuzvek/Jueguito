/**
 * Combat balance configuration — shared between client and server.
 *
 * All tuning values for HP, damage, cooldowns, ranges, and respawn live here.
 * This is the single source of truth for combat balance. Nothing in this file
 * should be duplicated elsewhere.
 *
 * Structure is intentionally flat for now. When classes / equipment / spells
 * are added, this can evolve into a data-driven system (e.g. per-class
 * profiles, item modifiers, buff tables) without touching the consuming code
 * — just swap constants for lookup functions.
 */

/* ── Player vitals ── */

/** Starting and maximum HP for a player. */
export const PLAYER_MAX_HP = 400;

/** Starting and maximum mana for a player. */
export const PLAYER_MAX_MANA = 2000;

/** Mana restored per regen tick. */
export const MANA_REGEN_AMOUNT = 15;

/** Interval between mana regen ticks (ms). */
export const MANA_REGEN_TICK_MS = 1_000;

/** Delay before automatic respawn after death (ms). */
export const PLAYER_RESPAWN_MS = 3_000;

/* ── Melee ── */

/** Damage dealt by a basic melee hit. */
export const MELEE_DAMAGE = 150;

/* ── Channel healing / mana (hold Space / V — server tick, see statusEffects 100ms) ── */

/** Cadence for channel ticks; keep equal to server `EFFECT_TICK_MS` / status cleanup tick. */
export const POTION_CHANNEL_TICK_MS = 100;

/** HP added per tick while holding Space and not in global potion lock. */
export const CHANNEL_HEAL_HP_PER_TICK = 3;

/** Mana added per tick while holding V and not in global potion lock. */
export const CHANNEL_MANA_PER_TICK = 10;

/**
 * After melee hit or spell cast: block channel ticks until this elapses.
 * 600ms sits mid-way in 500–700ms: long enough to cover immediate follow-ups
 * (~1 melee GCD slice + buffer) without feeling like a hard silence for a full second.
 */
export const POTION_GLOBAL_LOCK_MS = 600;

/** Minimum time between melee attacks (ms). */
export const MELEE_COOLDOWN_MS = 500;

/* ── Ranged ── */

/** Damage dealt by a basic ranged hit. */
export const RANGED_DAMAGE = 7;

/** Minimum time between ranged attacks (ms). */
export const RANGED_COOLDOWN_MS = 800;

/** Maximum Chebyshev distance (tiles) for a ranged attack to land. */
export const RANGED_MAX_RANGE = 5;
