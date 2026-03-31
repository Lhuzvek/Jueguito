import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { getMeleeCooldownProgress, getRangedCooldownProgress } from "../net/cooldownStore";

interface CombatSlotsProps {
  canUseRanged: boolean;
}

/**
 * Melee (Ctrl) + Ranged (click) con overlay de cooldown — complementa la skill bar numérica.
 */
export function CombatSlots({ canUseRanged }: CombatSlotsProps): ReactElement {
  const meleeFill = useRef<HTMLDivElement>(null);
  const rangedFill = useRef<HTMLDivElement>(null);
  const meleeReady = useRef<HTMLSpanElement>(null);
  const rangedReady = useRef<HTMLSpanElement>(null);
  const [hover, setHover] = useState<"m" | "r" | null>(null);

  useEffect(() => {
    let raf = 0;
    function loop() {
      const mp = getMeleeCooldownProgress();
      const rp = getRangedCooldownProgress();
      if (meleeFill.current) {
        meleeFill.current.style.height = `${(1 - mp) * 100}%`;
        meleeFill.current.style.opacity = mp < 1 ? "0.75" : "0";
      }
      if (rangedFill.current) {
        rangedFill.current.style.height = `${(1 - rp) * 100}%`;
        rangedFill.current.style.opacity = rp < 1 ? "0.75" : "0";
      }
      if (meleeReady.current) meleeReady.current.style.opacity = mp >= 1 ? "1" : "0";
      if (rangedReady.current) rangedReady.current.style.opacity = rp >= 1 ? "1" : "0";
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={s.root}>
      <div
        style={{
          ...s.slot,
          boxShadow: hover === "m" ? "0 0 14px rgba(255,255,255,0.15)" : undefined,
        }}
        title="Ataque melee — Ctrl"
        onMouseEnter={() => setHover("m")}
        onMouseLeave={() => setHover((h) => (h === "m" ? null : h))}
      >
        <div style={s.cd} ref={meleeFill} />
        <span style={s.slotIcon}>⚔</span>
        <span style={s.slotLabel}>Melee</span>
        <kbd style={s.kbd}>Ctrl</kbd>
        <span style={s.ready} ref={meleeReady}>READY</span>
      </div>
      <div
        style={{
          ...s.slot,
          boxShadow: hover === "r" && canUseRanged ? "0 0 14px rgba(255,255,255,0.15)" : undefined,
          opacity: canUseRanged ? 1 : 0.42,
          filter: canUseRanged ? undefined : "grayscale(0.85)",
        }}
        title={
          canUseRanged
            ? "Ataque a distancia — clic en objetivo"
            : "Tu clase no usa ataque a distancia"
        }
        onMouseEnter={() => setHover("r")}
        onMouseLeave={() => setHover((h) => (h === "r" ? null : h))}
      >
        <div style={s.cd} ref={rangedFill} />
        <span style={s.slotIcon}>🏹</span>
        <span style={s.slotLabel}>Rango</span>
        <span style={s.kbdLite}>Clic</span>
        <span style={s.ready} ref={rangedReady}>READY</span>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: {
    display: "flex",
    gap: 8,
  },
  slot: {
    position: "relative",
    width: 56,
    height: 64,
    borderRadius: 10,
    background: "rgba(0,0,0,0.5)",
    border: "1px solid rgba(255,255,255,0.1)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    transition: "box-shadow 0.2s, transform 0.12s, border-color 0.2s",
    cursor: "default",
  },
  cd: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: "100%",
    height: "0%",
    background: "rgba(0,0,0,0.85)",
    pointerEvents: "none",
  },
  slotIcon: {
    fontSize: 18,
    zIndex: 1,
    lineHeight: 1,
    filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.8))",
  },
  slotLabel: {
    fontSize: 8,
    fontWeight: 700,
    color: "rgba(255,255,255,0.55)",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    zIndex: 1,
    marginTop: 2,
  },
  kbd: {
    fontSize: 9,
    fontWeight: 700,
    color: "#a8e6cf",
    background: "rgba(78,204,163,0.15)",
    border: "1px solid rgba(78,204,163,0.35)",
    borderRadius: 4,
    padding: "1px 5px",
    marginTop: 3,
    zIndex: 1,
    fontFamily: "inherit",
  },
  kbdLite: {
    fontSize: 8,
    fontWeight: 700,
    color: "#9ec8ff",
    marginTop: 3,
    zIndex: 1,
  },
  ready: {
    position: "absolute",
    bottom: 3,
    fontSize: 7,
    fontWeight: 800,
    letterSpacing: 0.5,
    color: "#69db7c",
    textShadow: "0 0 8px rgba(105,219,124,0.9)",
    zIndex: 2,
    opacity: 0,
    transition: "opacity 0.15s",
  },
};
