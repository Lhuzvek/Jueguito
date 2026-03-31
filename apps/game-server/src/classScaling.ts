/**
 * Per-class vitals and melee, scaled by runtime balance (admin) vs shared reference constants.
 */
import { CLASS_BALANCE_REF } from "@ao-web/shared";
import {
  getMeleeDamage,
  getPlayerMaxHp,
  getPlayerMaxMana,
} from "./runtimeBalance.js";
import { getRuntimeClassDef } from "./runtimeClasses.js";

export function scaledMaxHp(classId: string): number {
  const c = getRuntimeClassDef(classId);
  return Math.max(
    1,
    Math.round((c.maxHp * getPlayerMaxHp()) / CLASS_BALANCE_REF.maxHp),
  );
}

export function scaledMaxMana(classId: string): number {
  const c = getRuntimeClassDef(classId);
  return Math.max(
    1,
    Math.round((c.maxMana * getPlayerMaxMana()) / CLASS_BALANCE_REF.maxMana),
  );
}

export function effectiveMeleeDamage(classId: string): number {
  const c = getRuntimeClassDef(classId);
  return Math.max(
    1,
    Math.round((c.meleeDamage * getMeleeDamage()) / CLASS_BALANCE_REF.meleeDamage),
  );
}

export function spellDamageWithClassBonus(classId: string, base: number): number {
  const b = getRuntimeClassDef(classId).magicDamageBonus;
  return Math.max(0, base + b);
}
