import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import { entityStore } from "../net/entityStore";
import { manaStore } from "../net/manaStore";

interface PlayerVitalsProps {
  /** Dentro de la columna HUD derecha (ancho completo, sin sombra duplicada). */
  embedded?: boolean;
}

/**
 * HP + MP — solo lectura desde stores (sin lógica de combate).
 */
export function PlayerVitals({ embedded = false }: PlayerVitalsProps): ReactElement {
  const [hp, setHp] = useState(0);
  const [maxHp, setMaxHp] = useState(1);
  const [mana, setMana] = useState(0);
  const [maxMana, setMaxMana] = useState(1);

  useEffect(() => {
    function syncHp() {
      for (const e of entityStore.getAll()) {
        if (e.isSelf) {
          setHp(e.hp);
          setMaxHp(e.maxHp);
          return;
        }
      }
    }
    function syncMana() {
      setMana(manaStore.mana);
      setMaxMana(manaStore.maxMana);
    }
    const u1 = entityStore.subscribe(syncHp);
    const u2 = manaStore.subscribe(syncMana);
    syncHp();
    syncMana();
    return () => {
      u1();
      u2();
    };
  }, []);

  const hpR = maxHp > 0 ? hp / maxHp : 0;
  const mpR = maxMana > 0 ? mana / maxMana : 0;

  return (
    <div style={embedded ? s.wrapEmbedded : s.wrap}>
      <div style={s.row}>
        <span style={s.tagHp}>HP</span>
        <div style={s.track}>
          <div style={{ ...s.fillHp, width: `${(hpR * 100).toFixed(1)}%` }} />
          <span style={s.fillText}>
            {hp} / {maxHp}
          </span>
        </div>
      </div>
      <div style={s.row}>
        <span style={s.tagMp}>MP</span>
        <div style={s.track}>
          <div style={{ ...s.fillMp, width: `${(mpR * 100).toFixed(1)}%` }} />
          <span style={s.fillText}>
            {mana} / {maxMana}
          </span>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  wrap: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    minWidth: 220,
    padding: "12px 14px",
    borderRadius: 12,
    background: "rgba(0,0,0,0.62)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.45)",
  },
  wrapEmbedded: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    padding: "8px 0 0",
    borderRadius: 0,
    background: "transparent",
    border: "none",
    boxShadow: "none",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  tagHp: {
    width: 28,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1,
    color: "#ff6b6b",
    flexShrink: 0,
  },
  tagMp: {
    width: 28,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1,
    color: "#5c9eff",
    flexShrink: 0,
  },
  track: {
    position: "relative",
    flex: 1,
    height: 22,
    borderRadius: 8,
    background: "rgba(0,0,0,0.45)",
    overflow: "hidden",
    border: "1px solid rgba(255,255,255,0.06)",
  },
  fillHp: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    borderRadius: 8,
    background: "linear-gradient(90deg, #c92a2a 0%, #ff6b6b 100%)",
    transition: "width 0.12s ease-out",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15)",
  },
  fillMp: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    borderRadius: 8,
    background: "linear-gradient(90deg, #1864ab 0%, #4dabf7 100%)",
    transition: "width 0.12s ease-out",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15)",
  },
  fillText: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 700,
    color: "#fff",
    textShadow: "0 1px 3px rgba(0,0,0,0.9)",
    pointerEvents: "none",
    letterSpacing: 0.3,
  },
};
