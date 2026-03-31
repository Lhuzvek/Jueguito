/**
 * In-memory player class definitions (admin CRUD). Seeded from shared defaults.
 */
import {
  PLAYER_CLASS_IDS,
  PLAYER_CLASSES,
  type PlayerClass,
  type RuntimeClassBody,
  type RuntimeClassEntry,
  type RuntimeClassPatch,
  runtimeClassBodySchema,
} from "@ao-web/shared";

const store = new Map<string, RuntimeClassBody>();

function bodyFromPlayerClass(c: PlayerClass): RuntimeClassBody {
  return {
    name: c.name,
    maxHp: c.maxHp,
    maxMana: c.maxMana,
    meleeDamage: c.meleeDamage,
    magicDamageBonus: c.magicDamageBonus,
    canUseRanged: c.canUseRanged,
    allowedSpellIds: [...c.allowedSpellIds],
  };
}

function seedFromShared(): void {
  store.clear();
  for (const id of PLAYER_CLASS_IDS) {
    store.set(id, bodyFromPlayerClass(PLAYER_CLASSES[id]));
  }
}

seedFromShared();

export function resetRuntimeClassesToDefaults(): void {
  seedFromShared();
}

export function listRuntimeClassEntries(): RuntimeClassEntry[] {
  const out: RuntimeClassEntry[] = [];
  for (const [id, def] of store) {
    out.push({ id, ...def });
  }
  out.sort((a, b) => a.id.localeCompare(b.id));
  return out;
}

export function getPlayerClassCatalog(): { id: string; name: string }[] {
  return listRuntimeClassEntries().map((e) => ({ id: e.id, name: e.name }));
}

/** Authoritative class row for combat / scaling. */
export function getRuntimeClassDef(classId: string): PlayerClass {
  const row = store.get(classId);
  if (row) {
    return { id: classId, ...row };
  }
  if (classId === "warrior" || classId === "mage" || classId === "ranger") {
    return PLAYER_CLASSES[classId];
  }
  return { id: classId, ...bodyFromPlayerClass(PLAYER_CLASSES.warrior), name: `${classId} (fallback)` };
}

export function hasRuntimeClass(classId: string): boolean {
  return store.has(classId);
}

export function resolveEnterClassId(requested: string | null | undefined): string {
  const id = typeof requested === "string" && requested.length > 0 ? requested : "warrior";
  return store.has(id) ? id : "warrior";
}

export function createRuntimeClass(
  id: string,
  def: RuntimeClassBody,
): { ok: true } | { ok: false; message: string } {
  const parsed = runtimeClassBodySchema.safeParse(def);
  if (!parsed.success) return { ok: false, message: parsed.error.message };
  if (store.has(id)) return { ok: false, message: "Ya existe una clase con ese id" };
  store.set(id, parsed.data);
  return { ok: true };
}

export function updateRuntimeClass(
  id: string,
  patch: RuntimeClassPatch,
): { ok: true } | { ok: false; message: string } {
  if (!store.has(id)) return { ok: false, message: "Clase no encontrada" };
  const cur = store.get(id)!;
  const merged = { ...cur, ...patch };
  const parsed = runtimeClassBodySchema.safeParse(merged);
  if (!parsed.success) return { ok: false, message: parsed.error.message };
  store.set(id, parsed.data);
  return { ok: true };
}

export function deleteRuntimeClass(
  id: string,
): { ok: true } | { ok: false; message: string } {
  if (!store.has(id)) return { ok: false, message: "Clase no encontrada" };
  if (store.size <= 1) return { ok: false, message: "Debe quedar al menos una clase" };
  store.delete(id);
  return { ok: true };
}

/**
 * Quita hechizos que ya no existen en el registro runtime. Si una clase queda sin permitidos,
 * se asigna el primer id válido (orden lexicográfico) para no dejar la clase rota.
 */
export function stripDisallowedSpellsFromAllClasses(validSpellIds: ReadonlySet<string>): void {
  const fallback =
    validSpellIds.size > 0 ? [...validSpellIds].sort((a, b) => a.localeCompare(b))[0]! : null;
  for (const [classId, body] of store) {
    let next = body.allowedSpellIds.filter((sid) => validSpellIds.has(sid));
    if (next.length === 0 && fallback !== null) {
      next = [fallback];
    }
    if (next.length !== body.allowedSpellIds.length || next.some((s, i) => s !== body.allowedSpellIds[i])) {
      store.set(classId, { ...body, allowedSpellIds: next });
    }
  }
}
