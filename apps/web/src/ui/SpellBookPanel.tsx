import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactElement } from "react";
import { SKILL_BAR_SLOT_COUNT, type EquippedSpellSlots, type SpellDef } from "@ao-web/shared";
import { sendSpellLoadoutSet } from "../net/connection";
import { getHotkeyLabels, resetHotkeysToDefaults, setHotkeyForSlot, subscribeHotkeys } from "../net/hotkeyStore";
import { getSpellDefClient, subscribeSpellCatalog } from "../net/spellCatalogStore";
import {
  getAllowedSpellIds,
  getEquippedSpellSlots,
  subscribeSpellLoadout,
} from "../net/spellLoadoutStore";
import {
  formatCooldownSeconds,
  getSpellAlphaPresentation,
  SPELL_UI_CATEGORY_ORDER,
  targetTypeLabel,
  type SpellUiCategory,
} from "./spellUiAlpha";

type PickMode = string | "__empty__" | null;

type SpellTab = "all" | SpellUiCategory;

const SPELL_TABS: { id: SpellTab; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "Daño", label: "Daño" },
  { id: "Control", label: "Control" },
  { id: "Soporte", label: "Soporte" },
  { id: "Área", label: "Área" },
  { id: "Zona", label: "Zona" },
];

function categoryBadgeStyle(cat: SpellUiCategory): CSSProperties {
  const base: CSSProperties = {
    fontSize: 8,
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    padding: "2px 6px",
    borderRadius: 5,
    flexShrink: 0,
  };
  switch (cat) {
    case "Daño":
      return { ...base, background: "rgba(255,107,107,0.2)", color: "#ffa8a8", border: "1px solid rgba(255,107,107,0.35)" };
    case "Control":
      return { ...base, background: "rgba(151,117,250,0.2)", color: "#d0bfff", border: "1px solid rgba(151,117,250,0.35)" };
    case "Soporte":
      return { ...base, background: "rgba(105,219,124,0.18)", color: "#a8e6cf", border: "1px solid rgba(105,219,124,0.35)" };
    case "Área":
      return { ...base, background: "rgba(77,171,247,0.2)", color: "#a5d8ff", border: "1px solid rgba(77,171,247,0.35)" };
    case "Zona":
      return { ...base, background: "rgba(252,196,25,0.15)", color: "#ffe066", border: "1px solid rgba(252,196,25,0.35)" };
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
  const [spellTab, setSpellTab] = useState<SpellTab>("all");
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

  useEffect(() => {
    if (pick !== null) setEditBarOpen(true);
  }, [pick]);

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
    if (spellTab === "all") return sortedSpells;
    return sortedSpells.filter(({ id, def }) => {
      const ui = getSpellAlphaPresentation(id, def);
      return ui.category === spellTab;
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

  function equippedBadgeFor(spellId: string): string | null {
    if (!equipped) return null;
    const idx = equipped.findIndex((s) => s === spellId);
    if (idx < 0) return null;
    const hk = hotkeys[idx] ?? String(idx + 1);
    return `Equipado · ${hk}`;
  }

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.title}>Libro de hechizos</div>
        <div style={s.subtitle}>Alpha — nombres simples</div>
      </div>
      <p style={s.hint}>
        Categorías abajo. <strong style={{ color: "rgba(255,255,255,0.55)" }}>Editar barra</strong> para equipar (se abre al elegir un hechizo).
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

      <div style={s.spellGridScroll}>
        <div style={s.spellGrid}>
          <button
            type="button"
            style={{ ...s.card, ...s.cardEmpty, ...s.cardSpan2, ...(pick === "__empty__" ? s.cardOn : {}) }}
            onClick={() => setPick((p) => (p === "__empty__" ? null : "__empty__"))}
          >
            <span style={s.cardTitleSm}>Quitar de la barra</span>
            <span style={s.cardDescCompact}>Asigná a una casilla para vaciarla.</span>
          </button>

          {filteredSpells.length === 0 && spellTab !== "all" ? (
            <div style={s.emptyFilter}>No hay hechizos en esta categoría.</div>
          ) : null}

          {filteredSpells.map(({ id, def }) => {
            const ui = getSpellAlphaPresentation(id, def);
            const on = pick === id;
            const eq = equippedBadgeFor(id);
            const mana = def.manaCost ?? 0;
            return (
              <button
                key={id}
                type="button"
                style={{ ...s.card, ...(on ? s.cardOn : {}) }}
                onClick={() => setPick((p) => (p === id ? null : id))}
              >
                <div style={s.cardTop}>
                  <span style={categoryBadgeStyle(ui.category)}>{ui.category}</span>
                  {eq ? <span style={s.equipBadge}>{eq}</span> : null}
                </div>
                <div style={s.cardTitleSm}>{ui.displayName}</div>
                <p style={s.cardDescCompact}>{ui.description}</p>
                <div style={s.statsRowCompact}>
                  <span>{mana} maná</span>
                  <span style={s.statsDot}>·</span>
                  <span>{formatCooldownSeconds(def.cooldownMs)}</span>
                  <span style={s.statsDot}>·</span>
                  <span>{targetTypeLabel(def.targetType)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {editBarOpen ? (
        <>
          <div style={s.barSection}>
            <div style={s.barSectionTitle}>Tu barra {pick !== null ? "(elegí casilla)" : ""}</div>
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
    padding: "8px 8px 6px",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    minHeight: 0,
    flex: 1,
  },
  header: { marginBottom: 0, flexShrink: 0 },
  title: {
    fontSize: 14,
    fontWeight: 800,
    color: "#e8e8f4",
    letterSpacing: 0.2,
    margin: 0,
    lineHeight: 1.2,
  },
  subtitle: {
    fontSize: 9,
    fontWeight: 600,
    color: "rgba(155,155,203,0.85)",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 2,
  },
  hint: {
    margin: 0,
    fontSize: 10,
    color: "rgba(255,255,255,0.48)",
    lineHeight: 1.4,
    flexShrink: 0,
  },
  toolbar: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 6,
    flexShrink: 0,
  },
  tabRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 4,
    width: "100%",
  },
  tab: {
    padding: "4px 8px",
    fontSize: 9,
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
    padding: "6px 10px",
    fontSize: 9,
    fontWeight: 800,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "rgba(255,255,255,0.75)",
    cursor: "pointer",
  },
  /**
   * Ocupa el alto restante del panel y hace scroll interno (flex + minHeight:0).
   * Sin esto, minHeight fijo anterior recortaba el grid y no se veían hechizos.
   */
  spellGridScroll: {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    overflowX: "hidden",
    paddingRight: 2,
    marginRight: -2,
    WebkitOverflowScrolling: "touch",
  },
  spellGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 6,
    alignContent: "start",
  },
  card: {
    textAlign: "left",
    padding: "7px 8px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "linear-gradient(165deg, rgba(30,30,48,0.95) 0%, rgba(12,12,22,0.92) 100%)",
    color: "#e6e6ef",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    minWidth: 0,
    boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
  },
  cardSpan2: {
    gridColumn: "1 / -1",
  },
  cardEmpty: {
    background: "rgba(0,0,0,0.2)",
    borderStyle: "dashed",
  },
  cardOn: {
    borderColor: "rgba(105, 219, 124, 0.65)",
    boxShadow: "0 0 0 1px rgba(105, 219, 124, 0.25), 0 6px 20px rgba(105, 219, 124, 0.12)",
  },
  cardTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  equipBadge: {
    fontSize: 8,
    fontWeight: 700,
    color: "rgba(168, 230, 207, 0.95)",
    background: "rgba(105, 219, 124, 0.12)",
    border: "1px solid rgba(105, 219, 124, 0.28)",
    padding: "1px 5px",
    borderRadius: 999,
    whiteSpace: "nowrap",
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  cardTitleSm: {
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: 0.15,
    lineHeight: 1.2,
    color: "#fff",
  },
  cardDescCompact: {
    margin: 0,
    fontSize: 9,
    color: "rgba(255,255,255,0.52)",
    lineHeight: 1.3,
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  },
  statsRowCompact: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 3,
    fontSize: 8,
    fontWeight: 600,
    color: "rgba(255,255,255,0.62)",
    marginTop: 1,
  },
  statsDot: {
    opacity: 0.35,
    userSelect: "none",
  },
  emptyFilter: {
    gridColumn: "1 / -1",
    margin: 0,
    padding: "10px 6px",
    fontSize: 10,
    color: "rgba(255,255,255,0.38)",
    textAlign: "center",
  },
  barSection: {
    flexShrink: 0,
    paddingTop: 8,
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  barSectionTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: "rgba(255,255,255,0.4)",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  slotRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 5,
    justifyContent: "space-between",
  },
  slotBtn: {
    flex: "1 1 20%",
    minWidth: 36,
    padding: "6px 2px",
    borderRadius: 8,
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
  slotHk: { color: "#7ee8c5", fontWeight: 800, fontSize: 11 },
  slotSpell: { fontSize: 10, fontWeight: 800, opacity: 0.9, color: "#f1f3f5" },
  hkBlock: {
    flexShrink: 0,
    marginTop: 4,
    paddingTop: 8,
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  hkTitle: { fontSize: 10, color: "rgba(255,255,255,0.45)", marginBottom: 6, fontWeight: 700 },
  hkRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 5,
    fontSize: 10,
  },
  hkMeta: { flex: 1, color: "rgba(255,255,255,0.35)", fontSize: 9 },
  kbd: {
    minWidth: 30,
    textAlign: "center",
    padding: "3px 8px",
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(0,0,0,0.45)",
    fontSize: 11,
    fontWeight: 700,
    color: "#7ee8c5",
  },
  hkBtn: {
    fontSize: 9,
    padding: "3px 8px",
    borderRadius: 6,
    border: "1px solid #444",
    background: "#222",
    color: "#bbb",
    cursor: "pointer",
  },
  resetHk: {
    marginTop: 4,
    width: "100%",
    fontSize: 9,
    padding: "5px 0",
    borderRadius: 6,
    border: "1px solid #444",
    background: "transparent",
    color: "#888",
    cursor: "pointer",
  },
};
