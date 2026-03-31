import { useState } from "react";
import type { CSSProperties } from "react";
import type { GameSessionInfo } from "../net/types";
import { GameScene } from "../game/GameScene";
import { ChatPanel } from "./ChatPanel";
import { ErrorBoundary } from "./ErrorBoundary";
import { CombatSlots } from "./CombatSlots";
import { SkillBar } from "./SkillBar";
import { PotionHints } from "./PotionHints";
import { HudRightCard } from "./HudRightCard";
import { AdminBalancePanel } from "./AdminBalancePanel";
import { DebugFlyout } from "./DebugFlyout";
import { ControlsHelpOverlay } from "./ControlsHelpOverlay";

interface Props {
  session: GameSessionInfo;
  seqSent: number;
  seqConfirmed: number;
  lastReason: string;
  pendingCount: number;
  chatMode: boolean;
  logLines: string;
  onDisconnect: () => void;
  isAdmin: boolean;
}

export function GameShell({
  session,
  seqSent,
  seqConfirmed,
  lastReason,
  pendingCount,
  chatMode,
  logLines,
  onDisconnect,
  isAdmin,
}: Props) {
  const [adminBalanceOpen, setAdminBalanceOpen] = useState(false);

  return (
    <div style={s.viewport}>
      {isAdmin ? (
        <AdminBalancePanel open={adminBalanceOpen} onClose={() => setAdminBalanceOpen(false)} />
      ) : null}

      <DebugFlyout
        session={session}
        seqSent={seqSent}
        seqConfirmed={seqConfirmed}
        lastReason={lastReason}
        pendingCount={pendingCount}
        chatMode={chatMode}
        logLines={logLines}
      />

      <div style={s.mainRow}>
        {/* Área de juego: mapa solo arriba; HUD abajo en franja fija (no tapa el canvas) */}
        <div style={s.gameColumn}>
          <div style={s.gamePlayArea}>
            <ErrorBoundary label="GameScene">
              <GameScene
                blockedTiles={session.blockedTiles}
                mapGroundZones={session.mapGroundZones}
                mapWidth={session.mapWidth}
                mapHeight={session.mapHeight}
              />
            </ErrorBoundary>

            <ControlsHelpOverlay canUseRanged={session.canUseRanged} />

            <div style={s.topLeft}>
              <span style={s.logo}>Agite</span>
              {isAdmin ? (
                <button
                  type="button"
                  style={s.adminPill}
                  onClick={() => setAdminBalanceOpen((v) => !v)}
                >
                  Admin
                </button>
              ) : null}
            </div>
          </div>

          <div style={s.bottomHud}>
            <div style={s.bottomHudChat}>
              <ErrorBoundary label="ChatPanel">
                <ChatPanel />
              </ErrorBoundary>
            </div>
            <div style={s.bottomHudActions}>
              <PotionHints />
              <div style={s.skillRow}>
                <CombatSlots canUseRanged={session.canUseRanged} />
                <div style={s.skillSep} />
                <ErrorBoundary label="SkillBar">
                  <SkillBar />
                </ErrorBoundary>
              </div>
            </div>
          </div>
        </div>

        {/* Panel HUD fijo: reserva ancho real en el layout (no flotante) */}
        <div style={s.rightPanel}>
          <ErrorBoundary label="HudRight">
            <HudRightCard
              session={session}
              seqSent={seqSent}
              seqConfirmed={seqConfirmed}
              lastReason={lastReason}
              pendingCount={pendingCount}
              onDisconnect={onDisconnect}
            />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  viewport: {
    position: "fixed",
    inset: 0,
    overflow: "hidden",
    background: "#07070f",
    fontFamily: "system-ui, 'Segoe UI', sans-serif",
    color: "#e9ecef",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
  },
  mainRow: {
    flex: 1,
    display: "flex",
    flexDirection: "row",
    minHeight: 0,
    minWidth: 0,
    overflow: "hidden",
  },
  gameColumn: {
    position: "relative",
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflow: "visible",
    display: "flex",
    flexDirection: "column",
  },
  gamePlayArea: {
    position: "relative",
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px 8px 8px",
  },
  bottomHud: {
    flexShrink: 0,
    display: "flex",
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    padding: "8px 12px 12px",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(5,5,12,0.92)",
    zIndex: 30,
    pointerEvents: "auto",
    overflow: "visible",
  },
  bottomHudChat: {
    flex: "0 1 320px",
    minWidth: 0,
    maxWidth: "42vw",
    position: "relative",
    overflow: "visible",
    alignSelf: "flex-end",
  },
  bottomHudActions: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  rightPanel: {
    flex: "0 0 292px",
    width: 292,
    maxWidth: "min(304px, 94vw)",
    alignSelf: "stretch",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    overflow: "hidden",
    boxSizing: "border-box",
    borderLeft: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(8,8,18,0.98)",
  },
  topLeft: {
    position: "absolute",
    top: 16,
    left: 16,
    zIndex: 40,
    display: "flex",
    alignItems: "center",
    gap: 10,
    pointerEvents: "auto",
  },
  logo: {
    fontSize: 13,
    fontWeight: 900,
    letterSpacing: 4,
    color: "rgba(105, 219, 124, 0.85)",
    textShadow: "0 2px 12px rgba(0,0,0,0.6)",
    userSelect: "none",
  },
  adminPill: {
    padding: "5px 12px",
    fontSize: 10,
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: 1,
    borderRadius: 8,
    border: "1px solid rgba(105, 219, 124, 0.4)",
    background: "rgba(0,0,0,0.45)",
    color: "#a8e6cf",
    cursor: "pointer",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    transition: "background 0.15s, border-color 0.15s",
  },
  skillRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 12,
    padding: "10px 14px 12px",
    borderRadius: 14,
    background: "rgba(0,0,0,0.55)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 10px 40px rgba(0,0,0,0.45)",
  },
  skillSep: {
    width: 1,
    alignSelf: "stretch",
    minHeight: 48,
    background: "rgba(255,255,255,0.08)",
    marginBottom: 4,
  },
};
