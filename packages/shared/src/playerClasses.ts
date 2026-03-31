/**
 * Character classes — shared server + client (names, ids, base tuning).
 * Server scales vs {@link PLAYER_MAX_HP}, {@link PLAYER_MAX_MANA}, {@link MELEE_DAMAGE} and runtime balance.
 */
import { z } from "zod";
import { MELEE_DAMAGE, PLAYER_MAX_HP, PLAYER_MAX_MANA } from "./combat.js";

/** Warrior — pocos hechizos, utilidad + burst básico. */
const WARRIOR_SPELLS = ["remo", "descarga", "explosion"] as const;
/** Mage — catálogo amplio. */
const MAGE_SPELLS = [
  "inmo",
  "remo",
  "chispa",
  "descarga",
  "rayo_helado",
  "explosion",
  "nova_helada",
  "campo_llamas",
  "nube_venenosa",
] as const;
/** Ranger — control a distancia + zonas. */
const RANGER_SPELLS = ["inmo", "descarga", "explosion", "nova_helada", "rayo_helado", "campo_llamas"] as const;

/** Runtime class id (seeded with warrior / mage / ranger; admin may add more). */
export type PlayerClassId = string;

export const PLAYER_CLASS_IDS = ["warrior", "mage", "ranger"] as const;

export const playerClassIdSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(/^[a-zA-Z0-9_-]+$/);

export interface PlayerClass {
  id: string;
  name: string;
  maxHp: number;
  maxMana: number;
  meleeDamage: number;
  /** Flat bonus added to spell direct damage (enemy / ground instant, not zone ticks). */
  magicDamageBonus: number;
  canUseRanged: boolean;
  /** Spell ids (global registry) this class may equip in the skill bar. */
  allowedSpellIds: readonly string[];
}

export const PLAYER_CLASSES: Record<(typeof PLAYER_CLASS_IDS)[number], PlayerClass> = {
  warrior: {
    id: "warrior",
    name: "Guerrero",
    maxHp: 400,
    maxMana: 2000,
    meleeDamage: 300,
    magicDamageBonus: 0,
    canUseRanged: false,
    allowedSpellIds: WARRIOR_SPELLS,
  },
  mage: {
    id: "mage",
    name: "Mago",
    maxHp: 330,
    maxMana: 4000,
    meleeDamage: 150,
    magicDamageBonus: 10,
    canUseRanged: false,
    allowedSpellIds: MAGE_SPELLS,
  },
  ranger: {
    id: "ranger",
    name: "Explorador",
    maxHp: 350,
    maxMana: 2000,
    meleeDamage: 150,
    magicDamageBonus: 0,
    canUseRanged: true,
    allowedSpellIds: RANGER_SPELLS,
  },
};

/** Reference stats used with runtime balance multipliers (warrior-aligned baseline for HP/mana in combat.ts). */
export const CLASS_BALANCE_REF = {
  maxHp: PLAYER_MAX_HP,
  maxMana: PLAYER_MAX_MANA,
  meleeDamage: MELEE_DAMAGE,
} as const;

/** Static defaults (client + server fallback when runtime has no row). */
export function getPlayerClassDef(id: string | null | undefined): PlayerClass {
  if (id === "warrior" || id === "mage" || id === "ranger") {
    return PLAYER_CLASSES[id];
  }
  if (id && typeof id === "string") {
    return { ...PLAYER_CLASSES.warrior, id, name: id };
  }
  return PLAYER_CLASSES.warrior;
}
