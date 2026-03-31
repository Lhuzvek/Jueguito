import type { CSSProperties, ReactElement } from "react";
import type { GameSessionInfo } from "../net/types";
import { Minimap } from "./Minimap";
import { PlayerVitals } from "./PlayerVitals";
import { SelfStatsStrip } from "./SelfStatsStrip";
import { TargetInfoPanel } from "./TargetInfoPanel";
import { SpellBookPanel } from "./SpellBookPanel";

interface Props {
  session: GameSessionInfo;
  seqSent: number;
  seqConfirmed: number;
  lastReason: string;
  pendingCount: number;
  onDisconnect: () => void;
}

export function HudRightCard({
  session,
  seqSent,
  seqConfirmed,
  lastReason,
  pendingCount,
  onDisconnect,
}: Props): ReactElement {
  return (
    <div style={s.card}>
      <div style={s.statsTop}>
        <div style={s.statLine}>
          <span style={s.muted}>Clase</span>
          <span style={s.val}>{session.className}</span>
        </div>
        <div style={s.statLine}>
          <span style={s.muted}>Mapa</span>
          <span style={s.val}>{session.mapId}</span>
        </div>
        <div style={s.statLine}>
          <span style={s.muted}>Entidad</span>
          <span style={{ ...s.val, ...s.mono }}>{session.selfEntityId.slice(0, 8)}…</span>
        </div>
        <SelfStatsStrip />
        <div style={s.statRow}>
          <span style={s.pill}>seq {seqSent}/{seqConfirmed}</span>
          {pendingCount > 0 ? (
            <span style={pendingCount > 3 ? s.pillWarn : s.pill}>{pendingCount} pend.</span>
          ) : null}
          {lastReason === "CORRECTION" ? <span style={s.pillErr}>corr</span> : null}
        </div>
      </div>

      <div style={s.spellRegion}>
        <SpellBookPanel />
      </div>

      <div style={s.vitalsBlock}>
        <PlayerVitals embedded />
      </div>

      <div style={s.targetBlock}>
        <TargetInfoPanel compact />
      </div>

      <div style={s.minimapBlock}>
        <Minimap
          compact
          blockedTiles={session.blockedTiles}
          mapWidth={session.mapWidth}
          mapHeight={session.mapHeight}
        />
      </div>

      <div style={s.footer}>
        <button type="button" style={s.outBtn} onClick={onDisconnect}>
          Salir
        </button>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  card: {
    flex: 1,
    width: "100%",
    minHeight: 0,
    borderRadius: 0,
    background: "transparent",
    backdropFilter: "none",
    WebkitBackdropFilter: "none",
    border: "none",
    boxShadow: "none",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
  spellRegion: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    padding: "0",
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  statsTop: {
    flexShrink: 0,
    padding: "8px 10px 8px",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  minimapBlock: {
    flexShrink: 0,
    padding: "8px 8px 4px",
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  vitalsBlock: {
    flexShrink: 0,
    padding: "0 8px 4px",
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  footer: {
    flexShrink: 0,
    padding: "6px 8px 8px",
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  statLine: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    fontSize: 11,
  },
  statRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    alignItems: "center",
  },
  muted: { color: "rgba(255,255,255,0.38)", fontWeight: 500 },
  val: { color: "rgba(255,255,255,0.88)", fontWeight: 600, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis" },
  mono: { fontFamily: "ui-monospace, monospace", fontSize: 10 },
  pill: {
    fontSize: 10,
    fontWeight: 600,
    color: "rgba(255,255,255,0.55)",
    background: "rgba(255,255,255,0.06)",
    padding: "2px 8px",
    borderRadius: 6,
  },
  pillWarn: {
    fontSize: 10,
    fontWeight: 700,
    color: "#fcc419",
    background: "rgba(252,196,25,0.12)",
    padding: "2px 8px",
    borderRadius: 6,
  },
  pillErr: {
    fontSize: 10,
    fontWeight: 700,
    color: "#ff6b6b",
    background: "rgba(255,107,107,0.12)",
    padding: "2px 8px",
    borderRadius: 6,
  },
  outBtn: {
    width: "100%",
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,80,80,0.12)",
    color: "#ffa8a8",
    fontWeight: 600,
    fontSize: 11,
    cursor: "pointer",
    transition: "background 0.15s, border-color 0.15s",
  },
  targetBlock: {
    flexShrink: 0,
    borderTop: "1px solid rgba(255,255,255,0.06)",
    padding: "6px 8px 8px",
    maxHeight: 140,
    overflowY: "auto",
  },
};
