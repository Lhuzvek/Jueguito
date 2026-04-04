import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactElement } from "react";
import { SKILL_BAR_SLOT_COUNT, type EquippedSpellSlots, type SpellDef } from "@ao-web/shared";
import { sendSpellLoadoutSet } from "../net/connection";
import { getHotkeyLabels, resetHotkeysToDefaults, setHotkeyForSlot, subscribeHotkeys } from "../net/hotkeyStore";
import { pushSpellDetailsToChat, tryCastSpellFromBook } from "../net/spellBookCast";
import { getSpellDefClient, subscribeSpellCatalog } from "../net/spellCatalogStore";
import {
  getAllowedSpellIds,
  getEquippedSpellSlots,
  subscribeSpellLoadout,
} from "../net/spellLoadoutStore";
import { getSpellAlphaPresentation, SPELL_UI_CATEGORY_ORDER, type SpellUiCategory } from "./spellUiAlpha";

type PickMode = string | "__empty__" | null;

type SpellBookTab = "all" | "Daño" | "Control" | "Soporte" | "Área";

const SPELL_TABS: { id: SpellBookTab; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "Daño", label: "Daño" },
  { id: "Control", label: "Control" },
  { id: "Soporte", label: "Soporte" },
  { id: "Área", label: "Área" },
];

function spellMatchesBookTab(category: SpellUiCategory, tab: SpellBookTab): boolean {
  if (tab === "all") return true;
  if (tab === "Área") return category === "Área" || category === "Zona";
  return category === tab;
}

function categoryTagStyle(cat: SpellUiCategory): CSSProperties {
  const base: CSSProperties = {
    fontSize: 7,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.3,
    padding: "0 4px",
    borderRadius: 4,
    flexShrink: 0,
    opacity: 0.85,
  };
  switch (cat) {
    case "Daño":
      return { ...base, color: "#ffa8a8", border: "1px solid rgba(255,107,107,0.35)" };
    case "Control":
      return { ...base, color: "#d0bfff", border: "1px solid rgba(151,117,250,0.35)" };
    case "Soporte":
      return { ...base, color: "#a8e6cf", border: "1px solid rgba(105,219,124,0.35)" };
    case "Área":
      return { ...base, color: "#a5d8ff", border: "1px solid rgba(77,171,247,0.35)" };
    case "Zona":
      return { ...base, color: "#ffe066", border: "1px solid rgba(252,196,25,0.35)" };
    default: {
      const _e: never = cat;
      return _e;
    }
  }
}

export function SpellBookPanel(): ReactElement {
  const [renderTick, setRenderTick] = useState(0);
  const [pick, setPick] = useState<PickMode>(null);
  const [rebindSlot, setRebindSlot] = useState<number | null>(null);
  const [spellTab, setSpellTab] = useState<SpellBookTab>("all");
  const [editBarOpen, setEditBarOpen] = useState(false);

  const bumpAll = useCallback(() => setRenderTick((t) => t + 1), []);
  useEffect(() => subscribeSpellLoadout(bumpAll), [bumpAll]);
  useEffect(() => subscribeHotkeys(bumpAll), [bumpAll]);
  useEffect(() => subscribeSpellCatalog(bumpAll), [bumpAll]);

  useEffect(() => {
    if (rebindSlot === null) return;
    const bindSlot: number = rebindSlot;
    function onKeyDown(e: KeyboardEvent) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setRebindSlot(null);
        return;
      }
      let k = e.key;
      if (k === " ") k = "Space";
      setHotkeyForSlot(bindSlot, k);
      setRebindSlot(null);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [rebindSlot]);

  const allowed = getAllowedSpellIds();
  const equipped = getEquippedSpellSlots();
  const hotkeys = getHotkeyLabels();

  const sortedSpells = useMemo(() => {
    const rows = allowed
      .map((id) => {
        const def = getSpellDefClient(id);
        return def ? { id, def } : null;
      })
      .filter((x): x is { id: string; def: SpellDef } => x !== null);

    rows.sort((a, b) => {
      const pa = getSpellAlphaPresentation(a.id, a.def);
      const pb = getSpellAlphaPresentation(b.id, b.def);
      const ord = SPELL_UI_CATEGORY_ORDER[pa.category] - SPELL_UI_CATEGORY_ORDER[pb.category];
      if (ord !== 0) return ord;
      return pa.displayName.localeCompare(pb.displayName, "es");
    });
    return rows;
  }, [allowed, renderTick]);

  const filteredSpells = useMemo(() => {
    return sortedSpells.filter(({ id, def }) => {
      const ui = getSpellAlphaPresentation(id, def);
      return spellMatchesBookTab(ui.category, spellTab);
    });
  }, [sortedSpells, spellTab]);

  const applySlot = useCallback(
    (slotIndex: number) => {
      if (pick === null || !equipped) return;
      const next = [...equipped] as (string | null)[];
      next[slotIndex] = pick === "__empty__" ? null : pick;
      sendSpellLoadoutSet(next as EquippedSpellSlots);
      setPick(null);
    },
    [equipped, pick],
  );

  function equippedHint(spellId: string): string | null {
    if (!equipped) return null;
    const idx = equipped.findIndex((s) => s === spellId);
    if (idx < 0) return null;
    const hk = hotkeys[idx] ?? String(idx + 1);
    return hk;
  }

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.title}>Libro de hechizos</div>
      </div>
      <p style={s.hint}>
        <strong>Lanzar</strong> castea cualquier hechizo permitido para tu clase. <strong>Equipar</strong> lo pone en la barra (atajos).
      </p>

      <div style={s.toolbar}>
        <div style={s.tabRow} role="tablist" aria-label="Categorías de hechizos">
          {SPELL_TABS.map((tab) => {
            const on = spellTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={on}
                style={{ ...s.tab, ...(on ? s.tabOn : {}) }}
                onClick={() => setSpellTab(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          style={s.editBarBtnFull}
          onClick={() => setEditBarOpen((v) => !v)}
          title={editBarOpen ? "Ocultar barra y atajos" : "Mostrar barra y atajos"}
        >
          {editBarOpen ? "Cerrar edición de barra" : "Editar barra"}
        </button>
      </div>

      <div style={s.listScroll}>
        <div style={s.list}>
          {filteredSpells.length === 0 && spellTab !== "all" ? (
            <div style={s.emptyFilter}>No hay hechizos en esta categoría.</div>
          ) : null}

          {filteredSpells.map(({ id, def }) => {
            const ui = getSpellAlphaPresentation(id, def);
            const hk = equippedHint(id);
            const picked = pick === id;
            return (
              <div
                key={id}
                style={{
                  ...s.row,
                  ...(picked ? s.rowPicked : {}),
                }}
              >
                <div style={s.rowText}>
                  <span style={s.spellName}>{ui.displayName}</span>
                  {spellTab === "all" ? <span style={categoryTagStyle(ui.category)}>{ui.category}</span> : null}
                  {hk ? <span style={s.equipHint}>· {hk}</span> : null}
                </div>
                <div style={s.rowActions}>
                  <button
                    type="button"
                    style={s.btnPrimary}
                    onClick={(e) => {
                      e.stopPropagation();
                      tryCastSpellFromBook(id, allowed);
                    }}
                  >
                    Lanzar
                  </button>
                  <button
                    type="button"
                    style={s.btnGhost}
                    onClick={(e) => {
                      e.stopPropagation();
                      pushSpellDetailsToChat(id, def);
                    }}
                  >
                    Detalles
                  </button>
                  <button
                    type="button"
                    style={s.btnGhost}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPick((p) => (p === id ? null : id));
                      setEditBarOpen(true);
                    }}
                  >
                    Equipar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {editBarOpen ? (
        <>
          <div style={s.barSection}>
            <div style={s.barSectionTitle}>Tu barra {pick !== null ? "(elegí casilla)" : ""}</div>
            <button
              type="button"
              style={s.clearBarBtn}
              onClick={() => setPick((p) => (p === "__empty__" ? null : "__empty__"))}
            >
              Quitar hechizo de una casilla
            </button>
            <div style={s.slotRow}>
              {Array.from({ length: SKILL_BAR_SLOT_COUNT }, (_, i) => {
                const sid = equipped?.[i] ?? null;
                const d = sid ? getSpellDefClient(sid) : null;
                const ui = d && sid ? getSpellAlphaPresentation(sid, d) : null;
                const hk = hotkeys[i] ?? `${i + 1}`;
                return (
                  <button
                    key={i}
                    type="button"
                    style={{
                      ...s.slotBtn,
                      ...(pick !== null ? s.slotBtnHi : {}),
                    }}
                    title={ui ? `${ui.displayName} — tecla ${hk}` : "Casilla vacía"}
                    onClick={() => applySlot(i)}
                  >
                    <span style={s.slotHk}>{hk}</span>
                    <span style={s.slotSpell}>{ui ? ui.barLabel : "—"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={s.hkBlock}>
            <div style={s.hkTitle}>Atajos de teclado</div>
            {Array.from({ length: SKILL_BAR_SLOT_COUNT }, (_, i) => (
              <div key={i} style={s.hkRow}>
                <kbd style={s.kbd}>{hotkeys[i] ?? "?"}</kbd>
                <span style={s.hkMeta}>casilla {i + 1}</span>
                <button type="button" style={s.hkBtn} onClick={() => setRebindSlot(i)}>
                  {rebindSlot === i ? "Pulsa tecla…" : "Cambiar"}
                </button>
              </div>
            ))}
            <button type="button" style={s.resetHk} onClick={() => resetHotkeysToDefaults()}>
              Restaurar teclas por defecto
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  wrap: {
    padding: "6px 6px 4px",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    minHeight: 0,
    flex: 1,
  },
  header: { marginBottom: 0, flexShrink: 0 },
  title: {
    fontSize: 13,
    fontWeight: 800,
    color: "#e8e8f4",
    letterSpacing: 0.2,
    margin: 0,
    lineHeight: 1.2,
  },
  hint: {
    margin: 0,
    fontSize: 8,
    color: "rgba(255,255,255,0.42)",
    lineHeight: 1.35,
    flexShrink: 0,
  },
  toolbar: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 4,
    flexShrink: 0,
  },
  tabRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 3,
    width: "100%",
  },
  tab: {
    padding: "3px 6px",
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: 0.3,
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(0,0,0,0.35)",
    color: "rgba(255,255,255,0.55)",
    cursor: "pointer",
    lineHeight: 1.2,
  },
  tabOn: {
    borderColor: "rgba(105, 219, 124, 0.45)",
    background: "rgba(105, 219, 124, 0.1)",
    color: "#a8e6cf",
  },
  editBarBtnFull: {
    width: "100%",
    padding: "5px 8px",
    fontSize: 8,
    fontWeight: 800,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "rgba(255,255,255,0.75)",
    cursor: "pointer",
  },
  listScroll: {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    overflowX: "hidden",
    paddingRight: 2,
    WebkitOverflowScrolling: "touch",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: "5px 6px",
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(0,0,0,0.22)",
  },
  rowPicked: {
    borderColor: "rgba(105, 219, 124, 0.45)",
    background: "rgba(105, 219, 124, 0.06)",
  },
  rowText: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
    minWidth: 0,
  },
  spellName: {
    fontSize: 11,
    fontWeight: 800,
    color: "#fff",
    flex: "1 1 auto",
    minWidth: 0,
    lineHeight: 1.2,
  },
  equipHint: {
    fontSize: 8,
    fontWeight: 600,
    color: "rgba(168, 230, 207, 0.75)",
    whiteSpace: "nowrap",
  },
  rowActions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 4,
    alignItems: "center",
  },
  btnPrimary: {
    padding: "3px 8px",
    fontSize: 9,
    fontWeight: 800,
    borderRadius: 5,
    border: "1px solid rgba(105, 219, 124, 0.45)",
    background: "rgba(105, 219, 124, 0.12)",
    color: "#c8f7dc",
    cursor: "pointer",
  },
  btnGhost: {
    padding: "3px 7px",
    fontSize: 8,
    fontWeight: 700,
    borderRadius: 5,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.04)",
    color: "rgba(255,255,255,0.75)",
    cursor: "pointer",
  },
  emptyFilter: {
    margin: 0,
    padding: "8px 4px",
    fontSize: 9,
    color: "rgba(255,255,255,0.35)",
    textAlign: "center",
  },
  clearBarBtn: {
    width: "100%",
    marginBottom: 6,
    padding: "4px 6px",
    fontSize: 8,
    borderRadius: 5,
    border: "1px dashed rgba(255,255,255,0.2)",
    background: "transparent",
    color: "rgba(255,255,255,0.45)",
    cursor: "pointer",
  },
  barSection: {
    flexShrink: 0,
    paddingTop: 6,
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  barSectionTitle: {
    fontSize: 9,
    fontWeight: 700,
    color: "rgba(255,255,255,0.4)",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  slotRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 4,
    justifyContent: "space-between",
  },
  slotBtn: {
    flex: "1 1 20%",
    minWidth: 36,
    padding: "5px 2px",
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(0,0,0,0.35)",
    color: "#ccc",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
    fontSize: 9,
  },
  slotBtnHi: {
    borderColor: "rgba(105, 219, 124, 0.45)",
    background: "rgba(105, 219, 124, 0.06)",
  },
  slotHk: { color: "#7ee8c5", fontWeight: 800, fontSize: 10 },
  slotSpell: { fontSize: 9, fontWeight: 800, opacity: 0.9, color: "#f1f3f5" },
  hkBlock: {
    flexShrink: 0,
    marginTop: 2,
    paddingTop: 6,
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  hkTitle: { fontSize: 9, color: "rgba(255,255,255,0.45)", marginBottom: 4, fontWeight: 700 },
  hkRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
    fontSize: 9,
  },
  hkMeta: { flex: 1, color: "rgba(255,255,255,0.35)", fontSize: 8 },
  kbd: {
    minWidth: 28,
    textAlign: "center",
    padding: "2px 6px",
    borderRadius: 5,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(0,0,0,0.45)",
    fontSize: 10,
    fontWeight: 700,
    color: "#7ee8c5",
  },
  hkBtn: {
    fontSize: 8,
    padding: "2px 6px",
    borderRadius: 5,
    border: "1px solid #444",
    background: "#222",
    color: "#bbb",
    cursor: "pointer",
  },
  resetHk: {
    marginTop: 2,
    width: "100%",
    fontSize: 8,
    padding: "4px 0",
    borderRadius: 5,
    border: "1px solid #444",
    background: "transparent",
    color: "#888",
    cursor: "pointer",
  },
};
