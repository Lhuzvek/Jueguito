/**
 * Persistent ground zones (hazards, lingering spell fields).
 *
 * Stacking is resolved per player, per tick, per category: at most one
 * logical application per category, with tie-break priority → magnitude → recency.
 * Different categories may apply in the same tick (e.g. fire damage + ice control).
 */
import type { StatusEffectId } from "./spells.js";

/* ── Categories (orthogonal axes — may coexist on the same player) ── */

export type GroundEffectCategory = "damage" | "control" | "utility";

/**
 * How overlapping instances in the same category merge for one tick.
 *
 * - highest_only: only the winning instance applies (default strict).
 * - refresh_duration: winner applies; control-style effects refresh duration.
 * - replace: same as highest_only for resolution (semantic hint for future overwrite rules).
 * - stack: winner chosen by tie-break; damagePerTick values from ALL overlapping
 *   instances in this category are summed for the tick (cap optional later).
 */
export type GroundStackRule = "highest_only" | "refresh_duration" | "replace" | "stack";

/** Client-only lingering zone look (server ignores). */
export type GroundPersistentClientVfx = "blaze" | "poison";

/* ── Definition (data-driven) ── */

export interface GroundEffectDef {
  id: string;
  name: string;
  category: GroundEffectCategory;
  stackRule: GroundStackRule;
  /** Higher wins ties first. */
  priority: number;
  /**
   * Tie-break after priority; also used as "strength" for stacking sums
   * when stackRule is "stack" (per-instance contribution).
   */
  magnitude: number;
  /** Damage dealt per tick while standing in the zone (0 = none). */
  damagePerTick?: number;
  /** Optional status applied each tick while inside (refresh per tick if set). */
  appliesStatus?: StatusEffectId;
  /** Duration for appliesStatus when refreshed each tick. */
  statusTickDurationMs?: number;
  /** How long the zone persists on the map (ms). */
  zoneDurationMs: number;
  /** Chebyshev radius in tiles from zone center. */
  radius: number;
  /**
   * Which procedural overlay the web client draws for spell-spawned persistent zones.
   * Omit for map hazards / defaults; spell zones should set explicitly.
   */
  persistentClientVfx?: GroundPersistentClientVfx;
}

/** Example / template entries — spells and map hazards reference these by id. */
export const GROUND_EFFECT_REGISTRY: Record<string, GroundEffectDef> = {
  /** Map hazard: burning ground — damage category. */
  hazard_fire_patch: {
    id: "hazard_fire_patch",
    name: "Fuego residual",
    category: "damage",
    stackRule: "highest_only",
    priority: 10,
    magnitude: 5,
    damagePerTick: 3,
    zoneDurationMs: 8_000,
    radius: 1,
  },
  /** Map hazard: ice slick — control category (coexists with fire). */
  hazard_ice_patch: {
    id: "hazard_ice_patch",
    name: "Hielo resbaladizo",
    category: "control",
    stackRule: "refresh_duration",
    priority: 8,
    magnitude: 4,
    appliesStatus: "slow",
    statusTickDurationMs: 550,
    zoneDurationMs: 6_000,
    radius: 1,
  },
  /**
   * Lingering fire from ground-target spells (Campo de llamas, trails).
   * Damage/stacking tuned in data; duration matches spell-spawned instance TTL.
   */
  spell_blaze_field: {
    id: "spell_blaze_field",
    name: "Campo de llamas",
    category: "damage",
    stackRule: "stack",
    priority: 11,
    magnitude: 6,
    damagePerTick: 2,
    zoneDurationMs: 10_000,
    radius: 2,
    persistentClientVfx: "blaze",
  },
  /**
   * Spell-spawned toxic cloud: light periodic damage + slow refresh (same tick as damage category).
   * Smaller footprint than blaze; lower priority so fire usually wins overlapping damage ties.
   */
  spell_poison_cloud: {
    id: "spell_poison_cloud",
    name: "Nube venenosa",
    category: "damage",
    stackRule: "highest_only",
    priority: 9,
    magnitude: 5,
    damagePerTick: 1,
    appliesStatus: "slow",
    statusTickDurationMs: 480,
    zoneDurationMs: 8_000,
    radius: 1,
    persistentClientVfx: "poison",
  },
  /** Example utility zone (buff pad) — for future use. */
  hazard_speed_sigil: {
    id: "hazard_speed_sigil",
    name: "Sigilo veloz",
    category: "utility",
    stackRule: "replace",
    priority: 5,
    magnitude: 2,
    zoneDurationMs: 5_000,
    radius: 0,
  },
};

export function getGroundEffectDef(id: string): GroundEffectDef | undefined {
  return GROUND_EFFECT_REGISTRY[id];
}

/**
 * Sort instances so the best candidate is first.
 * Order: priority ↓, magnitude ↓, placedAt ↓ (most recent wins last tie).
 */
export function compareGroundInstancesForResolution(
  a: { priority: number; magnitude: number; placedAt: number },
  b: { priority: number; magnitude: number; placedAt: number },
): number {
  if (b.priority !== a.priority) return b.priority - a.priority;
  if (b.magnitude !== a.magnitude) return b.magnitude - a.magnitude;
  return b.placedAt - a.placedAt;
}
