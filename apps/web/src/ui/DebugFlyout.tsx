import { useEffect, useState, type CSSProperties } from "react";
import type { GameSessionInfo } from "../net/types";

interface Props {
  session: GameSessionInfo;
  seqSent: number;
  seqConfirmed: number;
  lastReason: string;
  pendingCount: number;
  chatMode: boolean;
  logLines: string;
}

/**
 * Panel técnico oculto por defecto (` tecla). No forma parte del HUD de juego.
 */
export function DebugFlyout({
  session,
  seqSent,
  seqConfirmed,
  lastReason,
  pendingCount,
  chatMode,
  logLines,
}: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "`" || e.key === "Backquote") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open) return null;

  return (
    <div style={s.backdrop} role="dialog" aria-label="Debug">
      <div style={s.card}>
        <div style={s.head}>
          <strong>Debug</strong>
          <button type="button" style={s.close} onClick={() => setOpen(false)} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <p style={s.row}>
          Mapa {session.mapId} · {session.mapWidth}×{session.mapHeight}
        </p>
        <p style={s.row}>Entity {session.selfEntityId}</p>
        <p style={s.row}>
          Seq {seqSent} / {seqConfirmed} · pending {pendingCount} · {lastReason || "—"}
        </p>
        <p style={s.row}>Modo {chatMode ? "CHAT" : "juego"}</p>
        <pre style={s.log}>{logLines || "—"}</pre>
        <p style={s.hint}>Cerrar con ` o ✕</p>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 3000,
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    paddingTop: 48,
  },
  card: {
    width: "min(520px, 94vw)",
    maxHeight: "70vh",
    overflow: "auto",
    padding: 16,
    borderRadius: 12,
    background: "rgba(15,15,28,0.95)",
    border: "1px solid rgba(255,255,255,0.12)",
    boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
    fontSize: 12,
    color: "#ccc",
  },
  head: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    color: "#8ce99a",
  },
  close: {
    border: "none",
    background: "rgba(255,255,255,0.1)",
    color: "#fff",
    width: 28,
    height: 28,
    borderRadius: 6,
    cursor: "pointer",
  },
  row: { margin: "4px 0", fontFamily: "ui-monospace, monospace", fontSize: 11 },
  log: {
    marginTop: 12,
    padding: 10,
    background: "rgba(0,0,0,0.4)",
    borderRadius: 8,
    fontSize: 10,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    maxHeight: "40vh",
    overflow: "auto",
  },
  hint: { marginTop: 10, fontSize: 10, color: "#666" },
};
