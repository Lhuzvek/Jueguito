import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { ADMIN_DEBUG_LOG_CATEGORIES, type AdminDebugLogCategory } from "@ao-web/shared";
import {
  clearAdminDebugLogs,
  getAdminDebugLogs,
  subscribeAdminDebugLog,
} from "../net/adminDebugLogStore";

const ALL: AdminDebugLogCategory[] = [...ADMIN_DEBUG_LOG_CATEGORIES];

function defaultFilters(): Record<AdminDebugLogCategory, boolean> {
  const o = {} as Record<AdminDebugLogCategory, boolean>;
  for (const c of ALL) o[c] = true;
  return o;
}

export function AdminDebugLogSection() {
  const [, bump] = useState(0);
  const [filters, setFilters] = useState(defaultFilters);

  useEffect(() => subscribeAdminDebugLog(() => bump((n) => n + 1)), []);

  const entries = useMemo(() => {
    const raw = getAdminDebugLogs();
    return raw.filter((e) => filters[e.category]);
  }, [filters]);

  const toggle = useCallback((c: AdminDebugLogCategory) => {
    setFilters((prev) => ({ ...prev, [c]: !prev[c] }));
  }, []);

  const allOn = useCallback(() => setFilters(defaultFilters()), []);
  const allOff = useCallback(() => {
    const o = {} as Record<AdminDebugLogCategory, boolean>;
    for (const c of ALL) o[c] = false;
    setFilters(o);
  }, []);

  return (
    <div style={styles.wrap}>
      <div style={styles.toolbar}>
        <span style={styles.toolbarLabel}>Filtros</span>
        {ALL.map((c) => (
          <label key={c} style={styles.chip}>
            <input
              type="checkbox"
              checked={filters[c]}
              onChange={() => toggle(c)}
            />
            {c}
          </label>
        ))}
        <button type="button" style={styles.miniBtn} onClick={allOn}>
          Todas
        </button>
        <button type="button" style={styles.miniBtn} onClick={allOff}>
          Ninguna
        </button>
        <button
          type="button"
          style={styles.clearBtn}
          onClick={() => {
            clearAdminDebugLogs();
            bump((n) => n + 1);
          }}
        >
          Limpiar
        </button>
      </div>
      <p style={styles.hint}>
        Últimos {200} eventos (más recientes arriba). Solo tu cuenta admin recibe estos mensajes del servidor.
      </p>
      <div style={styles.scroller} role="log" aria-live="polite">
        {entries.length === 0 ? (
          <p style={styles.empty}>Sin entradas (o todo filtrado).</p>
        ) : (
          entries.map((e, i) => (
            <div key={`${e.timestamp}-${i}`} style={styles.line}>
              <div style={styles.lineHead}>
                <span style={{ ...styles.cat, ...catColor(e.category) }}>{e.category}</span>
                <span style={styles.time}>{e.timestamp}</span>
              </div>
              <div style={styles.msg}>{e.message}</div>
              {e.detail ? <div style={styles.detail}>{e.detail}</div> : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function catColor(c: AdminDebugLogCategory): CSSProperties {
  switch (c) {
    case "combat":
      return { color: "#f5a97a" };
    case "status":
      return { color: "#9db7ff" };
    case "ground":
      return { color: "#7dd3c0" };
    case "admin":
      return { color: "#c9a8e8" };
    case "error":
      return { color: "#ff7b7b" };
    case "resource":
      return { color: "#a8e6cf" };
    default:
      return { color: "#aaa" };
  }
}

const styles: Record<string, CSSProperties> = {
  wrap: { display: "flex", flexDirection: "column", gap: 8, minHeight: 200 },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    fontSize: 11,
  },
  toolbarLabel: { color: "#888", marginRight: 4 },
  chip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    color: "#bbb",
    cursor: "pointer",
    userSelect: "none",
  },
  miniBtn: {
    padding: "4px 8px",
    fontSize: 10,
    borderRadius: 6,
    border: "1px solid #454560",
    background: "#1a1a2e",
    color: "#ccc",
    cursor: "pointer",
  },
  clearBtn: {
    marginLeft: "auto",
    padding: "4px 10px",
    fontSize: 10,
    borderRadius: 6,
    border: "1px solid #6b3030",
    background: "#2a1818",
    color: "#ffb4b4",
    cursor: "pointer",
  },
  hint: { margin: 0, fontSize: 10, color: "#777", lineHeight: 1.4 },
  scroller: {
    flex: 1,
    maxHeight: "min(52vh, 480px)",
    overflowY: "auto",
    padding: 8,
    borderRadius: 8,
    background: "#0a0a12",
    border: "1px solid #252538",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 11,
    lineHeight: 1.35,
  },
  empty: { margin: 0, color: "#555", fontStyle: "italic" },
  line: { marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #1e1e2e" },
  lineHead: { display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 2 },
  cat: { fontWeight: 700, textTransform: "uppercase", fontSize: 10, letterSpacing: 0.5 },
  time: { color: "#555", fontSize: 10 },
  msg: { color: "#ddd" },
  detail: { color: "#888", marginTop: 2, wordBreak: "break-word" },
};
