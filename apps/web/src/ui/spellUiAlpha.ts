/**
 * Presentación del libro de hechizos: categoría y abreviatura de barra.
 * Nombre y descripción vienen del `SpellDef` (servidor / catálogo sync).
 */
import type { SpellDef, SpellTargetType, SpellUiCategory } from "@ao-web/shared";

export type { SpellUiCategory };

export interface SpellAlphaPresentation {
  displayName: string;
  category: SpellUiCategory;
  description: string;
  barLabel: string;
}

/** Orden de secciones en el libro de hechizos. */
export const SPELL_UI_CATEGORY_ORDER: Record<SpellUiCategory, number> = {
  Daño: 0,
  Control: 1,
  Soporte: 2,
  Área: 3,
  Zona: 4,
};

function inferCategory(def: SpellDef): SpellUiCategory {
  if (def.spawnsPersistentGroundEffectId) return "Zona";
  if (def.targetType === "ground") return "Área";
  if (def.cleansesDebuffs) return "Soporte";
  if (def.appliesStatus && !def.damage) return "Control";
  if (def.damage != null && def.damage > 0) return "Daño";
  return "Soporte";
}

function makeBarLabel(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = parts[0]![0];
    const b = parts[1]![0];
    if (a && b) return (a + b).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "?";
}

export function getSpellAlphaPresentation(_spellId: string, def: SpellDef): SpellAlphaPresentation {
  const category = def.uiCategory ?? inferCategory(def);
  return {
    displayName: def.name,
    category,
    description: def.description ?? "",
    barLabel: makeBarLabel(def.name),
  };
}

export function targetTypeLabel(t: SpellTargetType): string {
  switch (t) {
    case "enemy":
      return "Enemigo";
    case "self":
      return "Personal";
    case "friendly":
      return "Aliado";
    case "ground":
      return "Suelo / área";
    default: {
      const _e: never = t;
      return _e;
    }
  }
}

export function formatCooldownSeconds(cooldownMs: number): string {
  const s = Math.round(cooldownMs / 100) / 10;
  return `${s}s`;
}

/** Una línea para el chat (botón Detalles del libro). */
export function formatSpellDetailChatLine(spellId: string, def: SpellDef): string {
  const ui = getSpellAlphaPresentation(spellId, def);
  const mana = def.manaCost ?? 0;
  const cd = formatCooldownSeconds(def.cooldownMs);
  const tgt = targetTypeLabel(def.targetType);
  const desc = (def.description ?? "").trim() || "—";
  return `${ui.displayName}: ${desc}. Mana: ${mana}. CD: ${cd}. Objetivo: ${tgt}.`;
}
