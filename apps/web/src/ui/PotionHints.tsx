import type { CSSProperties, ReactElement } from "react";
import {
  CHANNEL_HEAL_HP_PER_TICK,
  CHANNEL_MANA_PER_TICK,
  POTION_CHANNEL_TICK_MS,
  POTION_GLOBAL_LOCK_MS,
} from "@ao-web/shared";

/** Una línea — canales de vida/maná (no afecta gameplay). */
export function PotionHints(): ReactElement {
  return (
    <div
      style={s.root}
      title={`Tick ${POTION_CHANNEL_TICK_MS}ms · lock ${POTION_GLOBAL_LOCK_MS}ms tras melee/spell`}
    >
      <span style={s.k}>Espacio</span>
      <span style={s.v}>+{CHANNEL_HEAL_HP_PER_TICK} HP</span>
      <span style={s.dot}>·</span>
      <span style={s.k}>V</span>
      <span style={s.v}>+{CHANNEL_MANA_PER_TICK} MP</span>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    fontSize: 11,
    fontWeight: 600,
    color: "rgba(255,255,255,0.42)",
    letterSpacing: 0.2,
    pointerEvents: "none",
    userSelect: "none",
    textShadow: "0 1px 4px rgba(0,0,0,0.8)",
  },
  k: { color: "rgba(255,255,255,0.65)" },
  v: { color: "rgba(105, 219, 124, 0.85)" },
  dot: { color: "rgba(255,255,255,0.2)", margin: "0 2px" },
};
