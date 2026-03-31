import { SPELL_REGISTRY, type SpellDef } from "@ao-web/shared";

function cloneCatalogFromShared(): Record<string, SpellDef> {
  const o: Record<string, SpellDef> = {};
  for (const [k, v] of Object.entries(SPELL_REGISTRY)) {
    o[k] = { ...v };
  }
  return o;
}

let catalog: Record<string, SpellDef> = cloneCatalogFromShared();
const subs = new Set<() => void>();

export function getSpellCatalog(): Record<string, SpellDef> {
  return catalog;
}

export function getSpellDefClient(id: string): SpellDef | undefined {
  return catalog[id];
}

export function setSpellCatalogFromServer(spells: SpellDef[]): void {
  const next: Record<string, SpellDef> = {};
  for (const s of spells) {
    next[s.id] = { ...s };
  }
  catalog = next;
  for (const s of subs) s();
}

export function subscribeSpellCatalog(cb: () => void): () => void {
  subs.add(cb);
  return () => subs.delete(cb);
}

export function getClientSpellIdsSorted(): string[] {
  return Object.keys(catalog).sort((a, b) => a.localeCompare(b));
}

export function resetSpellCatalogClient(): void {
  catalog = cloneCatalogFromShared();
  for (const s of subs) s();
}
