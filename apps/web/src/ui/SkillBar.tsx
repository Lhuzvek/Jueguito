import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type MouseEvent } from "react";
import { SKILL_BAR_SLOT_COUNT } from "@ao-web/shared";
import { getSpellDefClient, subscribeSpellCatalog } from "../net/spellCatalogStore";
import { getSpellAlphaPresentation } from "./spellUiAlpha";
import { getSpellCooldownProgress } from "../net/cooldownStore";
import { getHotkeyLabels, subscribeHotkeys } from "../net/hotkeyStore";
import { subscribeArmedSpell, getArmedSpell, setArmedSpell } from "../net/input";
import { getEquippedSpellSlots, subscribeSpellLoadout } from "../net/spellLoadoutStore";
import { manaStore } from "../net/manaStore";

const SLOT = 56;
const GAP = 8;

export function SkillBar(): ReactElement {
  const fillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [, setLoadoutTick] = useState(0);
  const [, setHotkeyTick] = useState(0);
  const [armed, setArmed] = useState<string | null>(getArmedSpell);
  const hoverRef = useRef<number | null>(null);
  const [press, setPress] = useState<number | null>(null);

  useEffect(() => subscribeArmedSpell(setArmed), []);
  useEffect(() => subscribeSpellLoadout(() => setLoadoutTick((n) => n + 1)), []);
  useEffect(() => subscribeHotkeys(() => setHotkeyTick((n) => n + 1)), []);
  useEffect(() => subscribeSpellCatalog(() => setLoadoutTick((n) => n + 1)), []);

  const equipped = getEquippedSpellSlots();
  const hotkeys = getHotkeyLabels();

  useEffect(() => {
    let rafId = 0;
    function loop() {
      const hover = hoverRef.current;
      const currentArmed = getArmedSpell();
      const currentMana = manaStore.mana;
      const slots = getEquippedSpellSlots();
      for (let i = 0; i < SKILL_BAR_SLOT_COUNT; i++) {
        const spellId = slots?.[i] ?? null;
        const def = spellId ? getSpellDefClient(spellId) : undefined;
        const cost = def?.manaCost ?? 0;
        const hasMana = cost === 0 || currentMana >= cost;

        const p = spellId ? getSpellCooldownProgress(spellId) : 1;
        const ready = spellId ? p >= 1 && hasMana : false;
        const fill = fillRefs.current[i];
        if (fill) {
          fill.style.height = `${(1 - p) * 100}%`;
          fill.style.opacity = spellId && p >= 1 ? "0" : "0.82";
        }
        const label = labelRefs.current[i];
        if (label) {
          label.style.opacity = ready ? "1" : "0";
        }
        const slot = slotRefs.current[i];
        if (slot) {
          const isArmed = spellId !== null && spellId === currentArmed;
          slot.style.borderColor = isArmed
            ? "rgba(105, 219, 124, 0.95)"
            : ready
              ? "rgba(105, 219, 124, 0.45)"
              : hasMana || !spellId
                ? "rgba(255,255,255,0.12)"
                : "rgba(255, 80, 80, 0.35)";
          slot.style.boxShadow = isArmed
            ? "0 0 16px rgba(105, 219, 124, 0.45), inset 0 0 20px rgba(105, 219, 124, 0.08)"
            : ready
              ? "0 0 12px rgba(105, 219, 124, 0.2)"
              : hover === i
                ? "0 0 14px rgba(255,255,255,0.12)"
                : "none";
        }
      }
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div style={s.root}>
      {Array.from({ length: SKILL_BAR_SLOT_COUNT }, (_, i) => {
        const spellId = equipped?.[i] ?? null;
        const def = spellId ? getSpellDefClient(spellId) : undefined;
        const ui = def && spellId ? getSpellAlphaPresentation(spellId, def) : null;
        const keyLabel = hotkeys[i] ?? String(i + 1);
        const isEmpty = !def;
        const isArmed = spellId !== null && spellId === armed;
        const letter = ui?.barLabel ?? "—";

        function onDown(e: MouseEvent) {
          e.preventDefault();
          setPress(i);
        }
        function onUp() {
          setPress(null);
        }

        function onClick() {
          if (!spellId || !def) return;
          setArmedSpell(getArmedSpell() === spellId ? null : spellId);
        }

        return (
          <div
            key={i}
            role="button"
            tabIndex={0}
            title={ui ? `${ui.displayName} — tecla ${keyLabel}` : `Casilla ${i + 1} vacía`}
            style={{
              ...s.slot,
              width: SLOT,
              minHeight: SLOT + 10,
              ...(isEmpty ? s.slotEmpty : {}),
              ...(isArmed ? s.slotArmed : {}),
              transform: press === i ? "scale(0.94)" : "scale(1)",
            }}
            ref={(el) => {
              slotRefs.current[i] = el;
            }}
            onMouseEnter={() => { hoverRef.current = i; }}
            onMouseLeave={() => {
              if (hoverRef.current === i) hoverRef.current = null;
              setPress(null);
            }}
            onMouseDown={isEmpty ? undefined : onDown}
            onMouseUp={onUp}
            onClick={isEmpty ? undefined : onClick}
          >
            <div style={s.cdOverlay} ref={(el) => { fillRefs.current[i] = el; }} />
            <div style={{ ...s.iconOrb, ...(isEmpty ? { opacity: 0.25 } : {}) }}>
              <span style={s.iconLetter}>{letter}</span>
            </div>
            <span style={s.typeHint}>
              {def?.targetType === "enemy" ? "●" : def?.targetType === "friendly" ? "◆" : def?.targetType === "ground" ? "◎" : ""}
            </span>
            <kbd style={s.hotkey}>{keyLabel}</kbd>
            <span style={s.ready} ref={(el) => { labelRefs.current[i] = el; }}>READY</span>
          </div>
        );
      })}
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: {
    display: "flex",
    gap: GAP,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  slot: {
    position: "relative",
    borderRadius: 12,
    background: "rgba(0,0,0,0.55)",
    border: "1px solid rgba(255,255,255,0.1)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
    paddingTop: 8,
    overflow: "hidden",
    transition: "transform 0.08s ease-out, border-color 0.15s, box-shadow 0.2s ease",
    cursor: "pointer",
  },
  slotArmed: {
    borderWidth: 2,
  },
  slotEmpty: {
    opacity: 0.3,
    border: "1px dashed rgba(255,255,255,0.08)",
    cursor: "default",
  },
  cdOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: "100%",
    height: "0%",
    background: "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.92) 40%)",
    pointerEvents: "none",
  },
  iconOrb: {
    width: 34,
    height: 34,
    borderRadius: "50%",
    background: "linear-gradient(145deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 100%)",
    border: "1px solid rgba(255,255,255,0.14)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
    marginBottom: 2,
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)",
  },
  iconLetter: {
    fontSize: 13,
    fontWeight: 800,
    color: "#f1f3f5",
    textShadow: "0 1px 3px rgba(0,0,0,0.8)",
  },
  typeHint: {
    fontSize: 9,
    color: "rgba(255,255,255,0.45)",
    height: 10,
    lineHeight: "10px",
    zIndex: 1,
  },
  hotkey: {
    fontSize: 11,
    fontWeight: 800,
    color: "#a8e6cf",
    background: "rgba(0,0,0,0.35)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 5,
    padding: "2px 7px",
    marginTop: 4,
    zIndex: 1,
    fontFamily: "inherit",
    lineHeight: 1,
  },
  ready: {
    position: "absolute",
    bottom: 4,
    fontSize: 7,
    fontWeight: 900,
    letterSpacing: 0.8,
    color: "#69db7c",
    textShadow: "0 0 10px rgba(105,219,124,0.95)",
    zIndex: 2,
    opacity: 0,
    transition: "opacity 0.12s",
  },
};
