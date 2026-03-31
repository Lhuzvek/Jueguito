import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { AdminBalanceSnapshot } from "@ao-web/shared";
import { getAdminBalanceSnapshot, subscribeAdminBalanceResponse } from "../net/balanceClientStore";
import { sendAdminBalanceRequest } from "../net/connection";
import { AdminClassesSection } from "./AdminClassesSection";
import { AdminDebugLogSection } from "./AdminDebugLogSection";
import { AdminSpellsSection } from "./AdminSpellsSection";

const SNAPSHOT_KEYS = [
  "meleeDamage",
  "meleeCooldownMs",
  "potionGlobalLockMs",
  "channelTickMs",
  "channelHealHpPerTick",
  "channelManaPerTick",
  "manaRegenAmount",
  "manaRegenTickMs",
  "playerMaxHp",
  "playerMaxMana",
  "spellInmoManaCost",
  "spellRayoHeladoManaCost",
  "spellRayoHeladoDamage",
] as const satisfies readonly (keyof AdminBalanceSnapshot)[];

const FIELD_GROUPS: { title: string; keys: readonly (keyof AdminBalanceSnapshot)[] }[] = [
  {
    title: "Combate",
    keys: ["meleeDamage", "spellInmoManaCost", "spellRayoHeladoDamage", "spellRayoHeladoManaCost"],
  },
  {
    title: "Ritmos / intervalos",
    keys: [
      "meleeCooldownMs",
      "potionGlobalLockMs",
      "channelTickMs",
      "channelHealHpPerTick",
      "channelManaPerTick",
      "manaRegenAmount",
      "manaRegenTickMs",
    ],
  },
  {
    title: "Recursos (máximos)",
    keys: ["playerMaxHp", "playerMaxMana"],
  },
];

const LABELS: Record<keyof AdminBalanceSnapshot, string> = {
  meleeDamage: "Daño melee",
  spellInmoManaCost: "Maná — Inmovilizar (inmo)",
  spellRayoHeladoDamage: "Daño — Rayo Helado (fuerte)",
  spellRayoHeladoManaCost: "Maná — Rayo Helado (fuerte)",
  meleeCooldownMs: "Cooldown melee (ms)",
  potionGlobalLockMs: "Bloqueo global pociones / post skill (ms)",
  channelTickMs: "Tick global canal + efectos (ms)",
  channelHealHpPerTick: "Curación canal vida / tick",
  channelManaPerTick: "Recarga canal maná / tick",
  manaRegenAmount: "Maná regen pasiva / tick",
  manaRegenTickMs: "Intervalo regen pasiva (ms)",
  playerMaxHp: "HP máximo",
  playerMaxMana: "Maná máximo",
};

function snapshotToForm(s: AdminBalanceSnapshot): Record<string, string> {
  const o: Record<string, string> = {};
  for (const k of SNAPSHOT_KEYS) {
    o[k] = String(s[k]);
  }
  return o;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AdminBalancePanel({ open, onClose }: Props) {
  const [tab, setTab] = useState<"balance" | "classes" | "spells" | "logs">("balance");
  const [form, setForm] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<string>("");

  const refreshFormFromStore = useCallback(() => {
    const snap = getAdminBalanceSnapshot();
    if (snap) setForm(snapshotToForm(snap));
  }, []);

  useEffect(() => {
    return subscribeAdminBalanceResponse((msg) => {
      if (msg.ok) {
        setForm(snapshotToForm(msg.config));
        setStatus("Sincronizado con el servidor (solo memoria hasta reiniciar).");
      } else {
        setStatus(`Error: ${msg.message} (${msg.code})`);
      }
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    sendAdminBalanceRequest({ action: "get" });
    setStatus("Cargando…");
  }, [open]);

  useEffect(() => {
    if (!open) setTab("balance");
  }, [open]);

  const onField = useCallback((key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const applyPatch = useCallback(() => {
    const base = getAdminBalanceSnapshot();
    if (!base) {
      setStatus("Esperando snapshot del servidor…");
      sendAdminBalanceRequest({ action: "get" });
      return;
    }
    const patch: Partial<AdminBalanceSnapshot> = {};
    for (const key of SNAPSHOT_KEYS) {
      const raw = form[key]?.trim() ?? "";
      if (raw === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || !Number.isInteger(n)) {
        setStatus(`Valor inválido en ${LABELS[key]}`);
        return;
      }
      if (n !== base[key]) (patch as Record<string, number>)[key] = n;
    }
    if (Object.keys(patch).length === 0) {
      setStatus("Sin cambios respecto al servidor.");
      return;
    }
    setStatus("Aplicando en servidor…");
    sendAdminBalanceRequest({ action: "patch", patch });
  }, [form]);

  const resetDefaults = useCallback(() => {
    setStatus("Restaurando defaults…");
    sendAdminBalanceRequest({ action: "reset" });
  }, []);

  const groupedFields = useMemo(() => FIELD_GROUPS, []);

  if (!open) return null;

  return (
    <div style={styles.backdrop} role="dialog" aria-label="Panel de balance admin">
      <div style={styles.panel}>
        <div style={styles.head}>
          <strong style={styles.title}>Admin (alpha, en memoria)</strong>
          <button type="button" style={styles.iconBtn} onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <div style={styles.tabs}>
          <button
            type="button"
            style={{ ...styles.tab, ...(tab === "balance" ? styles.tabOn : {}) }}
            onClick={() => setTab("balance")}
          >
            Balance
          </button>
          <button
            type="button"
            style={{ ...styles.tab, ...(tab === "classes" ? styles.tabOn : {}) }}
            onClick={() => setTab("classes")}
          >
            Clases
          </button>
          <button
            type="button"
            style={{ ...styles.tab, ...(tab === "spells" ? styles.tabOn : {}) }}
            onClick={() => setTab("spells")}
          >
            Hechizos
          </button>
          <button
            type="button"
            style={{ ...styles.tab, ...(tab === "logs" ? styles.tabOn : {}) }}
            onClick={() => setTab("logs")}
          >
            Logs
          </button>
        </div>
        <p style={styles.hint}>
          Solo tu sesión admin. Los valores viven en RAM del servidor hasta reiniciarlo.
        </p>

        {tab === "balance" ? (
          <>
            <div style={styles.scroller}>
              {groupedFields.map((g) => (
                <section key={g.title} style={styles.section}>
                  <h3 style={styles.sectionTitle}>{g.title}</h3>
                  {g.keys.map((key) => (
                    <label key={key} style={styles.row}>
                      <span style={styles.label}>{LABELS[key]}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        style={styles.input}
                        value={form[key] ?? ""}
                        onChange={(e) => onField(key, e.target.value)}
                      />
                    </label>
                  ))}
                </section>
              ))}
            </div>

            <div style={styles.actions}>
              <button type="button" style={styles.primary} onClick={applyPatch}>
                Aplicar cambios
              </button>
              <button type="button" style={styles.secondary} onClick={resetDefaults}>
                Reset defaults
              </button>
              <button type="button" style={styles.secondary} onClick={() => { refreshFormFromStore(); setStatus("Formulario recargado desde último snapshot local."); }}>
                Recargar formulario
              </button>
            </div>
            {status ? <p style={styles.status}>{status}</p> : null}
          </>
        ) : tab === "classes" ? (
          <div style={styles.scroller}>
            <AdminClassesSection active={open && tab === "classes"} />
          </div>
        ) : tab === "spells" ? (
          <div style={styles.scroller}>
            <AdminSpellsSection active={open && tab === "spells"} />
          </div>
        ) : (
          <div style={styles.scroller}>
            <AdminDebugLogSection />
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.55)",
    zIndex: 2000,
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "stretch",
    padding: 16,
  },
  panel: {
    width: "min(640px, 100%)",
    background: "#12121f",
    border: "1px solid #2a2a44",
    borderRadius: 12,
    display: "flex",
    flexDirection: "column",
    maxHeight: "100%",
    boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
  },
  head: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 14px",
    borderBottom: "1px solid #2a2a44",
  },
  title: { color: "#7ee8c5", fontSize: 15 },
  tabs: {
    display: "flex",
    gap: 6,
    padding: "8px 14px 0",
    borderBottom: "1px solid #2a2a44",
  },
  tab: {
    padding: "8px 14px",
    fontSize: 12,
    fontWeight: 600,
    border: "none",
    borderRadius: "8px 8px 0 0",
    background: "transparent",
    color: "#888",
    cursor: "pointer",
  },
  tabOn: {
    background: "#1a1a2e",
    color: "#7ee8c5",
    border: "1px solid #2a2a44",
    borderBottomColor: "#1a1a2e",
    marginBottom: -1,
  },
  iconBtn: {
    border: "none",
    background: "#2a2a44",
    color: "#ccc",
    width: 32,
    height: 32,
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 16,
    lineHeight: 1,
  },
  hint: {
    margin: "10px 14px 0",
    fontSize: 11,
    color: "#888",
    lineHeight: 1.45,
  },
  scroller: {
    overflowY: "auto",
    padding: "12px 14px",
    flex: 1,
  },
  section: { marginBottom: 16 },
  sectionTitle: {
    margin: "0 0 8px",
    fontSize: 12,
    color: "#9b9bcb",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    marginBottom: 10,
  },
  label: { fontSize: 12, color: "#bbb" },
  input: {
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid #353550",
    background: "#0d0d18",
    color: "#eee",
    fontSize: 14,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    padding: "12px 14px",
    borderTop: "1px solid #2a2a44",
  },
  primary: {
    padding: "8px 14px",
    borderRadius: 8,
    border: "none",
    background: "#2d8a5c",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondary: {
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #454560",
    background: "#1a1a2e",
    color: "#ccc",
    cursor: "pointer",
  },
  status: {
    margin: "0 14px 12px",
    fontSize: 12,
    color: "#c9c9e8",
  },
};
