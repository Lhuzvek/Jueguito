/**
 * Lanza un hechizo desde el libro. El servidor valida clase permitida + gameplay;
 * la barra solo afecta hotkeys, no la elegibilidad del cast desde el libro.
 */
import type { SpellDef } from "@ao-web/shared";
import { formatSpellDetailChatLine } from "../ui/spellUiAlpha";
import { sendSpellCast } from "./connection";
import { recordSpellCast } from "./cooldownStore";
import { chatStore } from "./chatStore";
import { entityStore } from "./entityStore";
import { clearArmedSpell, getLastClickedTarget, setArmedSpell } from "./input";
import { getSpellDefClient } from "./spellCatalogStore";

function pushSystem(text: string): void {
  chatStore.push({
    entityId: "",
    name: "Sistema",
    text,
    timestamp: new Date().toISOString(),
    isSelf: false,
  });
}

function getSelfEntity(): { entityId: string; position: { x: number; y: number } } | null {
  for (const e of entityStore.getAll()) {
    if (e.isSelf) return { entityId: e.entityId, position: e.position };
  }
  return null;
}

/**
 * Intenta castear desde el libro. Devuelve true si se envió `spell.cast` o se armó el hechizo.
 */
export function tryCastSpellFromBook(spellId: string, allowedSpellIds: readonly string[]): boolean {
  if (!allowedSpellIds.includes(spellId)) {
    pushSystem("Este hechizo no está disponible para tu clase.");
    return false;
  }
  const def = getSpellDefClient(spellId);
  if (!def) return false;

  const self = getSelfEntity();
  if (!self) {
    pushSystem("No estás en el mundo.");
    return false;
  }

  switch (def.targetType) {
    case "self": {
      recordSpellCast(spellId);
      sendSpellCast(spellId);
      return true;
    }
    case "enemy": {
      const tid = getLastClickedTarget();
      if (!tid || tid === self.entityId) {
        setArmedSpell(spellId);
        pushSystem("Seleccioná un enemigo en el mapa y hacé clic, o usá un atajo de la barra.");
        return true;
      }
      recordSpellCast(spellId);
      sendSpellCast(spellId, tid);
      clearArmedSpell();
      return true;
    }
    case "friendly": {
      if (def.range === 0) {
        recordSpellCast(spellId);
        sendSpellCast(spellId, self.entityId);
        clearArmedSpell();
        return true;
      }
      const tid = getLastClickedTarget();
      if (!tid) {
        setArmedSpell(spellId);
        pushSystem("Seleccioná un objetivo en el mapa y hacé clic.");
        return true;
      }
      recordSpellCast(spellId);
      sendSpellCast(spellId, tid);
      clearArmedSpell();
      return true;
    }
    case "ground": {
      recordSpellCast(spellId);
      sendSpellCast(spellId, undefined, { x: self.position.x, y: self.position.y });
      clearArmedSpell();
      return true;
    }
  }
}

export function pushSpellDetailsToChat(spellId: string, def: SpellDef): void {
  chatStore.push({
    entityId: "",
    name: "Libro",
    text: formatSpellDetailChatLine(spellId, def),
    timestamp: new Date().toISOString(),
    isSelf: true,
  });
}
