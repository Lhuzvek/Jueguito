/**
 * Spell & status-effect definitions — shared between client and server.
 *
 * Data-driven: add new spells by adding entries to SPELL_REGISTRY.
 * The server spell executor reads these definitions at runtime.
 * The client reads them for UI (cooldowns, names, icons/labels).
 */

import { MOVE_STEP_MS } from "./gameplay.js";

/* ── Spell target types ── */

export type SpellTargetType = "enemy" | "self" | "friendly" | "ground";

/* ── Status effect IDs ── */

export type StatusEffectId = "immobilize" | "slow";

/** Optional numeric tweaks applied while the status is active (data-driven). */
export interface StatusEffectModifiers {
  /**
   * Multiplies {@link MOVE_STEP_MS} for tile steps (server + client cadence / smoothing).
   * Values &gt; 1 lengthen the step. Combine rule: {@link getEffectiveMoveStepMs} uses the maximum multiplier among active statuses.
   */
  moveStepDurationMultiplier?: number;
  /** When true, server rejects starting a new tile step (total movement block). */
  blocksTileMovement?: boolean;
}

/** Client-only presentation hints (must stay in sync with gameplay intent). */
export interface StatusEffectVisualHints {
  /** Apply the “root / frost” body tint used for full tile-lock feedback. */
  applyRootTint?: boolean;
}

export interface StatusEffectDef {
  id: StatusEffectId;
  name: string;
  durationMs: number;
  type: "debuff" | "buff";
  modifiers?: StatusEffectModifiers;
  visuals?: StatusEffectVisualHints;
}

export const STATUS_EFFECTS: Record<StatusEffectId, StatusEffectDef> = {
  immobilize: {
    id: "immobilize",
    name: "Inmovilización",
    durationMs: 2_000,
    type: "debuff",
    modifiers: { blocksTileMovement: true },
    visuals: { applyRootTint: true },
  },
  slow: {
    id: "slow",
    name: "Lentitud",
    durationMs: 2_500,
    type: "debuff",
    modifiers: { moveStepDurationMultiplier: 2.25 },
  },
};

/** Resolve registry entry for a runtime status id string (e.g. from protocol). */
export function getStatusEffectDef(statusId: string): StatusEffectDef | undefined {
  if (Object.prototype.hasOwnProperty.call(STATUS_EFFECTS, statusId)) {
    return STATUS_EFFECTS[statusId as StatusEffectId];
  }
  return undefined;
}

/**
 * Effective tile-step duration: `MOVE_STEP_MS × max(moveStepDurationMultiplier)` over all
 * active statuses that define that modifier. If none, returns `MOVE_STEP_MS`.
 * Statuses that only use {@link StatusEffectModifiers.blocksTileMovement} do not affect this value.
 */
export function getEffectiveMoveStepMs(activeStatusIds: ReadonlySet<string>): number {
  let maxMultiplier = 1;
  for (const statusId of activeStatusIds) {
    const def = getStatusEffectDef(statusId);
    const m = def?.modifiers?.moveStepDurationMultiplier;
    if (m != null && m > maxMultiplier) maxMultiplier = m;
  }
  return Math.round(MOVE_STEP_MS * maxMultiplier);
}

/** True when any active status lengthens the move step (for UI hints). */
export function hasActiveMoveStepSlowing(activeStatusIds: ReadonlySet<string>): boolean {
  return getEffectiveMoveStepMs(activeStatusIds) > MOVE_STEP_MS;
}

/** True when any active status blocks starting tile steps (server + prediction alignment). */
export function activeStatusesBlockTileMovement(activeStatusIds: ReadonlySet<string>): boolean {
  for (const statusId of activeStatusIds) {
    if (getStatusEffectDef(statusId)?.modifiers?.blocksTileMovement === true) return true;
  }
  return false;
}

/** True when registry says to show the root / frost body tint. */
export function activeStatusesApplyRootTintVisual(activeStatusIds: ReadonlySet<string>): boolean {
  for (const statusId of activeStatusIds) {
    if (getStatusEffectDef(statusId)?.visuals?.applyRootTint === true) return true;
  }
  return false;
}

/* ── Spell definitions ── */

/** Categoría visible en libro de hechizos (alpha / CRUD admin). */
export const SPELL_UI_CATEGORIES = ["Daño", "Control", "Soporte", "Área", "Zona"] as const;
export type SpellUiCategory = (typeof SPELL_UI_CATEGORIES)[number];

/** Number of skill bar slots (hotkeys 1–8 by default on client). */
export const SKILL_BAR_SLOT_COUNT = 8;

export interface SpellDef {
  id: string;
  /** Nombre visible para jugadores (alpha: simple y funcional). */
  name: string;
  /** Categoría UI; si falta, el cliente puede inferirla. */
  uiCategory?: SpellUiCategory;
  /** Short tooltip / spellbook line. */
  description?: string;
  cooldownMs: number;
  /** 0 = self-cast, >0 = max Chebyshev distance to target */
  range: number;
  targetType: SpellTargetType;
  /** Mana cost to cast. 0 or undefined = free. */
  manaCost?: number;
  /** Direct damage dealt on hit (if any). */
  damage?: number;
  /** AoE blast radius in tiles (Chebyshev). Only used for "ground" spells. */
  radius?: number;
  /** Status effect applied on hit (if any) */
  appliesStatus?: StatusEffectId;
  /** Override the default status duration (ms). Falls back to StatusEffectDef.durationMs. */
  statusDurationMs?: number;
  /** If true, removes all debuffs from the target (self) */
  cleansesDebuffs?: boolean;
  /**
   * Ground spell: spawn a temporary persistent zone (`GROUND_EFFECT_REGISTRY` id).
   * When set, this cast does not apply instant `damage` / `appliesStatus` AoE (zone handles ticks).
   */
  spawnsPersistentGroundEffectId?: string;
}

export const SPELL_REGISTRY: Record<string, SpellDef> = {
  inmo: {
    id: "inmo",
    name: "Inmovilizar",
    uiCategory: "Control",
    description: "Impide moverse al objetivo por un tiempo.",
    cooldownMs: 4_000,
    range: 5,
    targetType: "enemy",
    manaCost: 300,
    appliesStatus: "immobilize",
  },
  remo: {
    id: "remo",
    name: "Remover",
    uiCategory: "Soporte",
    description: "Quita efectos negativos del objetivo.",
    cooldownMs: 3_000,
    range: 0,
    targetType: "friendly",
    manaCost: 80,
    cleansesDebuffs: true,
  },
  chispa: {
    id: "chispa",
    name: "Hechizo débil",
    uiCategory: "Daño",
    description: "Ataque mágico simple de bajo daño.",
    cooldownMs: 800,
    range: 5,
    targetType: "enemy",
    manaCost: 40,
    damage: 35,
  },
  descarga: {
    id: "descarga",
    name: "Hechizo medio",
    uiCategory: "Daño",
    description: "Ataque mágico equilibrado para hostigar.",
    cooldownMs: 1_500,
    range: 6,
    targetType: "enemy",
    manaCost: 200,
    damage: 210,
  },
  rayo_helado: {
    id: "rayo_helado",
    name: "Hechizo fuerte",
    uiCategory: "Daño",
    description: "Ataque mágico de alto costo y alto impacto.",
    cooldownMs: 3_500,
    range: 5,
    targetType: "enemy",
    manaCost: 1500,
    damage: 210,
    appliesStatus: "slow",
    statusDurationMs: 2_200,
  },
  explosion: {
    id: "explosion",
    name: "Explosión",
    uiCategory: "Área",
    description: "Explosión mágica instantánea en el suelo (daño en área).",
    cooldownMs: 5_000,
    range: 7,
    targetType: "ground",
    manaCost: 120,
    damage: 90,
    radius: 2,
  },
  nova_helada: {
    id: "nova_helada",
    name: "Área de hielo",
    uiCategory: "Área",
    description: "Crea una zona helada que ralentiza.",
    cooldownMs: 4_500,
    range: 6,
    targetType: "ground",
    manaCost: 100,
    radius: 2,
    appliesStatus: "slow",
    statusDurationMs: 1_600,
  },
  campo_llamas: {
    id: "campo_llamas",
    name: "Área de llamas",
    uiCategory: "Zona",
    description: "Crea una zona de fuego que daña con el tiempo.",
    cooldownMs: 7_000,
    range: 6,
    targetType: "ground",
    manaCost: 160,
    spawnsPersistentGroundEffectId: "spell_blaze_field",
  },
  nube_venenosa: {
    id: "nube_venenosa",
    name: "Área de veneno",
    uiCategory: "Zona",
    description: "Crea una zona venenosa que daña y debilita.",
    cooldownMs: 6_500,
    range: 5,
    targetType: "ground",
    manaCost: 140,
    spawnsPersistentGroundEffectId: "spell_poison_cloud",
  },
};

/** Ordered list of spell IDs for iteration / display. */
export const SPELL_IDS = Object.keys(SPELL_REGISTRY);

/** @deprecated Use per-class loadout + {@link defaultEquippedSpellSlots}. Mage-equivalent preset. */
export const DEFAULT_SKILL_BAR: readonly string[] = SPELL_IDS.slice(0, SKILL_BAR_SLOT_COUNT) as readonly string[];

/** Default digit hotkey display labels (client may override per slot). */
export const SKILL_BAR_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

/** UI-facing row derived from registry (client spellbook / tooltips). */
export interface SpellCatalogRow {
  id: string;
  name: string;
  manaCost: number;
  cooldownMs: number;
  targetType: SpellTargetType;
  description: string;
}

export function spellToCatalogRow(def: SpellDef): SpellCatalogRow {
  return {
    id: def.id,
    name: def.name,
    manaCost: def.manaCost ?? 0,
    cooldownMs: def.cooldownMs,
    targetType: def.targetType,
    description: def.description ?? "",
  };
}

/* ── Kill streak XP multiplier table ── */

export interface XpMultiplierEntry {
  minKills: number;
  multiplier: number;
}

/**
 * Sorted ascending by minKills. Lookup: find the last entry whose
 * minKills <= current streak. Data-driven — just add rows to rebalance.
 */
export const XP_MULTIPLIER_TABLE: readonly XpMultiplierEntry[] = [
  { minKills: 1,  multiplier: 1.0 },
  { minKills: 2,  multiplier: 1.1 },
  { minKills: 5,  multiplier: 1.5 },
  { minKills: 10, multiplier: 2.0 },
  { minKills: 25, multiplier: 3.0 },
];

/** Look up the XP multiplier for a given kill streak. */
export function getXpMultiplier(killStreak: number): number {
  let mult = 1.0;
  for (const entry of XP_MULTIPLIER_TABLE) {
    if (killStreak >= entry.minKills) mult = entry.multiplier;
    else break;
  }
  return mult;
}
