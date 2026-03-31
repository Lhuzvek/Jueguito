import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import { STATUS_EFFECTS } from "@ao-web/shared";
import { entityStore } from "../net/entityStore";
import { getLastClickedTarget, subscribeTarget } from "../net/input";
import type { GameEntity } from "../net/types";

function snapshot(entityId: string | null): GameEntity | null {
  if (!entityId) return null;
  return entityStore.get(entityId) ?? null;
}

interface TargetInfoProps {
  /** HUD compacto (tarjeta derecha). */
  compact?: boolean;
}

export function TargetInfoPanel({ compact }: TargetInfoProps): ReactElement {
  const [target, setTarget] = useState<GameEntity | null>(() =>
    snapshot(getLastClickedTarget()),
  );

  useEffect(() => {
    function refresh() {
      setTarget(snapshot(getLastClickedTarget()));
    }

    const unsubTarget = subscribeTarget(refresh);
    const unsubEntity = entityStore.subscribe(refresh);
    return () => { unsubTarget(); unsubEntity(); };
  }, []);

  const root = compact ? { ...s.root, ...s.rootCompact } : s.root;

  if (!target) {
    return (
      <div style={root}>
        <div style={compact ? { ...s.empty, ...s.emptyCompact } : s.empty}>Sin objetivo</div>
      </div>
    );
  }

  const hpRatio = target.maxHp > 0 ? target.hp / target.maxHp : 0;
  const hpColor = hpRatio > 0.5 ? "#4ecca3" : hpRatio > 0.25 ? "#ffaa33" : "#e94560";

  const statuses = Array.from(target.statusEffects);

  return (
    <div style={root}>
      {/* Header: name + dead badge */}
      <div style={s.header}>
        <span style={s.name}>{target.name}</span>
        {target.isDead && <span style={s.deadBadge}>DEAD</span>}
      </div>

      {/* HP bar */}
      <div style={s.barRow}>
        <span style={s.barLabel}>HP</span>
        <div style={s.barTrack}>
          <div
            style={{
              ...s.barFill,
              width: `${(hpRatio * 100).toFixed(0)}%`,
              background: hpColor,
            }}
          />
          <span style={s.barText}>
            {target.hp} / {target.maxHp}
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div style={s.statsRow}>
        <div style={s.stat}>
          <span style={s.statLabel}>Kills</span>
          <span style={target.killStreak > 0 ? s.statHighlight : s.statValue}>
            {target.killStreak}
          </span>
        </div>
        <div style={s.stat}>
          <span style={s.statLabel}>XP</span>
          <span style={target.xpMultiplier > 1 ? s.statAccent : s.statValue}>
            x{target.xpMultiplier.toFixed(1)}
          </span>
        </div>
        <div style={s.stat}>
          <span style={s.statLabel}>Pos</span>
          <span style={s.statValue}>
            {target.position.x},{target.position.y}
          </span>
        </div>
      </div>

      {/* Status effects */}
      {statuses.length > 0 && (
        <div style={s.statusRow}>
          {statuses.map((sid) => {
            const def = STATUS_EFFECTS[sid as keyof typeof STATUS_EFFECTS];
            const label = def?.name ?? sid;
            const isDebuff = def?.type === "debuff";
            return (
              <span
                key={sid}
                style={isDebuff ? s.statusDebuff : s.statusBuff}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: {
    background: "#131325",
    border: "1px solid #252540",
    borderRadius: 8,
    padding: "8px 10px",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    fontSize: 12,
  },
  rootCompact: {
    background: "transparent",
    border: "none",
    borderRadius: 0,
    padding: 0,
    gap: 5,
    fontSize: 11,
  },
  empty: {
    color: "#444",
    textAlign: "center",
    fontSize: 11,
    padding: "2px 0",
  },
  emptyCompact: {
    color: "rgba(255,255,255,0.28)",
    fontSize: 10,
    padding: "4px 0",
  },

  /* Header */
  header: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  name: {
    fontWeight: 700,
    color: "#e94560",
    fontSize: 13,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    flex: 1,
  },
  deadBadge: {
    fontSize: 9,
    fontWeight: 700,
    color: "#fff",
    background: "#993333",
    padding: "1px 5px",
    borderRadius: 3,
    letterSpacing: 1,
    flexShrink: 0,
  },

  /* HP bar */
  barRow: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: "#777",
    width: 20,
    textAlign: "right",
    flexShrink: 0,
  },
  barTrack: {
    position: "relative",
    flex: 1,
    height: 12,
    background: "#1a1a35",
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    borderRadius: 3,
    transition: "width 0.15s ease-out",
  },
  barText: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 9,
    fontWeight: 600,
    color: "#ddd",
    textShadow: "0 1px 2px #000",
    pointerEvents: "none",
  },

  /* Stats */
  statsRow: {
    display: "flex",
    gap: 10,
    justifyContent: "space-between",
  },
  stat: {
    display: "flex",
    gap: 4,
    alignItems: "center",
  },
  statLabel: {
    color: "#555",
    fontSize: 10,
    fontWeight: 500,
  },
  statValue: {
    color: "#999",
    fontSize: 11,
    fontWeight: 600,
  },
  statHighlight: {
    color: "#ff6633",
    fontSize: 11,
    fontWeight: 700,
  },
  statAccent: {
    color: "#4ecca3",
    fontSize: 11,
    fontWeight: 700,
  },

  /* Status effects */
  statusRow: {
    display: "flex",
    gap: 4,
    flexWrap: "wrap",
  },
  statusDebuff: {
    fontSize: 9,
    fontWeight: 600,
    color: "#ff6666",
    background: "#331a1a",
    padding: "1px 5px",
    borderRadius: 3,
    border: "1px solid #552222",
  },
  statusBuff: {
    fontSize: 9,
    fontWeight: 600,
    color: "#66ccff",
    background: "#1a2233",
    padding: "1px 5px",
    borderRadius: 3,
    border: "1px solid #223355",
  },
};
