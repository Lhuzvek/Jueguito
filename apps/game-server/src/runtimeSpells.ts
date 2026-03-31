/**
 * In-memory spell registry (admin CRUD). Seeded from shared defaults.
 */
import {
  GROUND_EFFECT_REGISTRY,
  SPELL_REGISTRY,
  spellDefWireSchema,
  type AdminRuntimeSpellBody,
  type SpellDef,
} from "@ao-web/shared";

function cloneDef(d: SpellDef): SpellDef {
  return { ...d };
}

function seedMap(): Map<string, SpellDef> {
  const m = new Map<string, SpellDef>();
  for (const [id, def] of Object.entries(SPELL_REGISTRY)) {
    m.set(id, cloneDef(def));
  }
  return m;
}

let spells = seedMap();

export function resetRuntimeSpellsToDefaults(): void {
  spells = seedMap();
}

export function listRuntimeSpellIds(): string[] {
  return [...spells.keys()].sort();
}

export function listRuntimeSpellsSorted(): SpellDef[] {
  return [...spells.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function getRuntimeSpell(spellId: string): SpellDef | undefined {
  return spells.get(spellId);
}

function validateGroundEffect(id: string | undefined): { ok: true } | { ok: false; message: string } {
  if (id === undefined) return { ok: true };
  if (!GROUND_EFFECT_REGISTRY[id]) {
    return { ok: false, message: `Zona de suelo desconocida: ${id}` };
  }
  return { ok: true };
}

export function createRuntimeSpell(
  id: string,
  body: AdminRuntimeSpellBody,
): { ok: true } | { ok: false; message: string } {
  if (spells.has(id)) return { ok: false, message: "Ya existe un hechizo con ese id" };
  const g = validateGroundEffect(body.spawnsPersistentGroundEffectId);
  if (!g.ok) return g;
  const merged: SpellDef = { id, ...body };
  const parsed = spellDefWireSchema.safeParse(merged);
  if (!parsed.success) return { ok: false, message: parsed.error.message };
  spells.set(id, parsed.data as SpellDef);
  return { ok: true };
}

export function updateRuntimeSpell(
  id: string,
  body: AdminRuntimeSpellBody,
): { ok: true } | { ok: false; message: string } {
  if (!spells.has(id)) return { ok: false, message: "Hechizo no encontrado" };
  const g = validateGroundEffect(body.spawnsPersistentGroundEffectId);
  if (!g.ok) return g;
  const merged: SpellDef = { id, ...body };
  const parsed = spellDefWireSchema.safeParse(merged);
  if (!parsed.success) return { ok: false, message: parsed.error.message };
  spells.set(id, parsed.data as SpellDef);
  return { ok: true };
}

export function deleteRuntimeSpell(
  id: string,
): { ok: true } | { ok: false; message: string } {
  if (!spells.has(id)) return { ok: false, message: "Hechizo no encontrado" };
  if (spells.size <= 1) return { ok: false, message: "Debe quedar al menos un hechizo en el servidor" };
  spells.delete(id);
  return { ok: true };
}

export function validRuntimeSpellIdSet(): ReadonlySet<string> {
  return new Set(spells.keys());
}
