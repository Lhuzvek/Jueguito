import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import { entityStore } from "../net/entityStore";

/** Racha y mult. XP del jugador local — una línea compacta. */
export function SelfStatsStrip(): ReactElement {
  const [streak, setStreak] = useState(0);
  const [mult, setMult] = useState(1);

  useEffect(() => {
    function sync() {
      for (const e of entityStore.getAll()) {
        if (e.isSelf) {
          setStreak(e.killStreak);
          setMult(e.xpMultiplier);
          return;
        }
      }
    }
    const u = entityStore.subscribe(sync);
    sync();
    return u;
  }, []);

  return (
    <div style={s.row}>
      <span style={s.item}>
        <span style={s.lab}>Racha</span>
        <span style={streak > 0 ? s.hot : s.num}>{streak}</span>
      </span>
      <span style={s.sep}>·</span>
      <span style={s.item}>
        <span style={s.lab}>XP</span>
        <span style={mult > 1 ? s.accent : s.num}>×{mult.toFixed(1)}</span>
      </span>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  row: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 11,
    marginTop: 2,
  },
  item: { display: "flex", alignItems: "center", gap: 4 },
  lab: { color: "rgba(255,255,255,0.35)", fontWeight: 500 },
  num: { color: "rgba(255,255,255,0.75)", fontWeight: 700 },
  hot: { color: "#ff922b", fontWeight: 800 },
  accent: { color: "#69db7c", fontWeight: 800 },
  sep: { color: "rgba(255,255,255,0.15)" },
};
