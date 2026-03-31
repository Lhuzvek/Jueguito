import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import {
  getControlsHelpVisible,
  subscribeControlsHelp,
} from "../net/controlsHelpStore";

interface Props {
  canUseRanged: boolean;
}

export function ControlsHelpOverlay({ canUseRanged }: Props): ReactElement | null {
  const [open, setOpen] = useState(getControlsHelpVisible);

  useEffect(() => {
    return subscribeControlsHelp(() => setOpen(getControlsHelpVisible()));
  }, []);

  if (!open) return null;

  const rows: { k: string; t: string }[] = [
    { k: "WASD", t: "Mover" },
    { k: "Ctrl", t: "Golpe" },
    ...(canUseRanged ? [{ k: "Click", t: "Rango" } as const] : []),
    { k: "1–8", t: "Hechizos" },
    { k: "Espacio", t: "Curar vida" },
    { k: "V", t: "Recuperar maná" },
    { k: "Enter", t: "Chat" },
  ];

  return (
    <div style={s.wrap} aria-live="polite">
      <div style={s.panel}>
        <div style={s.title}>Controles</div>
        <ul style={s.list}>
          {rows.map((row) => (
            <li key={row.k + row.t} style={s.item}>
              <kbd style={s.kbd}>{row.k}</kbd>
              <span style={s.sep}>→</span>
              <span style={s.txt}>{row.t}</span>
            </li>
          ))}
        </ul>
        <div style={s.footer}>
          <kbd style={s.kbdSm}>H</kbd>
          <span style={s.hint}>mostrar / ocultar ayuda</span>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  wrap: {
    position: "absolute",
    top: 52,
    left: 14,
    zIndex: 44,
    pointerEvents: "none",
    userSelect: "none",
  },
  panel: {
    minWidth: 200,
    maxWidth: 280,
    padding: "12px 14px 10px",
    borderRadius: 10,
    background: "rgba(0,0,0,0.6)",
    border: "1px solid rgba(255,255,255,0.1)",
    boxShadow: "0 8px 28px rgba(0,0,0,0.45)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
  },
  title: {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: "rgba(255,255,255,0.75)",
    marginBottom: 10,
  },
  list: {
    listStyle: "none",
    margin: 0,
    padding: 0,
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  item: {
    display: "flex",
    alignItems: "baseline",
    gap: 8,
    fontSize: 12,
    lineHeight: 1.35,
    color: "#e9ecef",
  },
  kbd: {
    display: "inline-block",
    minWidth: 52,
    padding: "2px 6px",
    fontSize: 10,
    fontWeight: 700,
    fontFamily: "ui-monospace, monospace",
    borderRadius: 4,
    background: "rgba(255,255,255,0.12)",
    border: "1px solid rgba(255,255,255,0.18)",
    color: "#fff",
    textAlign: "center",
  },
  kbdSm: {
    display: "inline-block",
    padding: "1px 5px",
    fontSize: 9,
    fontWeight: 700,
    fontFamily: "ui-monospace, monospace",
    borderRadius: 4,
    background: "rgba(255,255,255,0.1)",
    border: "1px solid rgba(255,255,255,0.15)",
    color: "rgba(255,255,255,0.9)",
  },
  sep: {
    opacity: 0.45,
    fontSize: 11,
  },
  txt: {
    flex: 1,
    color: "rgba(233,236,239,0.95)",
  },
  footer: {
    marginTop: 12,
    paddingTop: 8,
    borderTop: "1px solid rgba(255,255,255,0.08)",
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  hint: {
    fontSize: 10,
    color: "rgba(255,255,255,0.55)",
    letterSpacing: 0.2,
  },
};
