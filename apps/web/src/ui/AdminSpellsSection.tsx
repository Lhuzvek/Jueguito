import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactElement } from "react";
import {
  GROUND_EFFECT_REGISTRY,
  SPELL_UI_CATEGORIES,
  type AdminRuntimeSpellBody,
  type SpellDef,
  type SpellTargetType,
  type SpellUiCategory,
} from "@ao-web/shared";
import { sendAdminSpellsRequest } from "../net/connection";
import {
  getLastAdminSpellsResponse,
  subscribeAdminSpellsResponse,
} from "../net/adminSpellsClientStore";

interface Props {
  active: boolean;
}

const TARGETS: SpellTargetType[] = ["enemy", "self", "friendly", "ground"];
const STATUSES = ["", "immobilize", "slow"] as const;

function numOrUndef(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

function numReq(s: string, fallback: number): number {
  const n = numOrUndef(s);
  return n === undefined ? fallback : n;
}

function bodyFromSpell(s: SpellDef): AdminRuntimeSpellBody {
  return {
    name: s.name,
    uiCategory: (s.uiCategory ?? "Daño") as SpellUiCategory,
    description: s.description ?? "",
    cooldownMs: s.cooldownMs,
    range: s.range,
    targetType: s.targetType,
    manaCost: s.manaCost,
    damage: s.damage,
    radius: s.radius,
    appliesStatus: s.appliesStatus,
    statusDurationMs: s.statusDurationMs,
    cleansesDebuffs: s.cleansesDebuffs,
    spawnsPersistentGroundEffectId: s.spawnsPersistentGroundEffectId,
  };
}

export function AdminSpellsSection({ active }: Props): ReactElement {
  const [spells, setSpells] = useState<SpellDef[]>([]);
  const [status, setStatus] = useState("");
  const [filter, setFilter] = useState("");
  const [mode, setMode] = useState<"pick" | "create">("pick");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newId, setNewId] = useState("mi_hechizo");
  const [fields, setFields] = useState({
    name: "",
    uiCategory: "Daño" as SpellUiCategory,
    description: "",
    cooldownMs: "2000",
    range: "5",
    targetType: "enemy" as SpellTargetType,
    manaCost: "",
    damage: "",
    radius: "",
    appliesStatus: "" as "" | "immobilize" | "slow",
    statusDurationMs: "",
    cleansesDebuffs: false,
    spawnZone: "",
  });

  const applySnapshot = useCallback(() => {
    const snap = getLastAdminSpellsResponse();
    if (snap?.ok) setSpells(snap.spells);
  }, []);

  useEffect(() => {
    return subscribeAdminSpellsResponse((msg) => {
      if (msg.ok) {
        setSpells(msg.spells);
        setStatus(`Catálogo: ${msg.spells.length} hechizos (RAM servidor).`);
      } else {
        setStatus(`Error: ${msg.message} (${msg.code})`);
      }
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    sendAdminSpellsRequest({ action: "list" });
    applySnapshot();
  }, [active, applySnapshot]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return spells;
    return spells.filter(
      (s) => s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q),
    );
  }, [spells, filter]);

  const loadSpell = useCallback((s: SpellDef) => {
    setMode("pick");
    setSelectedId(s.id);
    const b = bodyFromSpell(s);
    setFields({
      name: b.name,
      uiCategory: b.uiCategory,
      description: b.description ?? "",
      cooldownMs: String(b.cooldownMs),
      range: String(b.range),
      targetType: b.targetType,
      manaCost: b.manaCost !== undefined ? String(b.manaCost) : "",
      damage: b.damage !== undefined ? String(b.damage) : "",
      radius: b.radius !== undefined ? String(b.radius) : "",
      appliesStatus: b.appliesStatus ?? "",
      statusDurationMs: b.statusDurationMs !== undefined ? String(b.statusDurationMs) : "",
      cleansesDebuffs: b.cleansesDebuffs ?? false,
      spawnZone: b.spawnsPersistentGroundEffectId ?? "",
    });
  }, []);

  const startCreate = useCallback(() => {
    setMode("create");
    setSelectedId(null);
    setNewId("mi_hechizo");
    setFields({
      name: "Nuevo hechizo",
      uiCategory: "Daño",
      description: "",
      cooldownMs: "2000",
      range: "5",
      targetType: "enemy",
      manaCost: "50",
      damage: "40",
      radius: "",
      appliesStatus: "",
      statusDurationMs: "",
      cleansesDebuffs: false,
      spawnZone: "",
    });
  }, []);

  const buildBodyFromFields = useCallback((): AdminRuntimeSpellBody => {
    return {
      name: fields.name.trim(),
      uiCategory: fields.uiCategory,
      description: fields.description.trim() || undefined,
      cooldownMs: numReq(fields.cooldownMs, 0),
      range: numReq(fields.range, 0),
      targetType: fields.targetType,
      manaCost: numOrUndef(fields.manaCost),
      damage: numOrUndef(fields.damage),
      radius: numOrUndef(fields.radius),
      appliesStatus: fields.appliesStatus || undefined,
      statusDurationMs: numOrUndef(fields.statusDurationMs),
      cleansesDebuffs: fields.cleansesDebuffs,
      spawnsPersistentGroundEffectId: fields.spawnZone.trim() || undefined,
    };
  }, [fields]);

  const save = useCallback(() => {
    if (mode === "create") {
      const id = newId.trim();
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(id)) {
        setStatus("Id inválido: usar minúsculas, números y _ (ej. rayo_rojo)");
        return;
      }
      sendAdminSpellsRequest({ action: "create", id, def: buildBodyFromFields() });
      return;
    }
    if (!selectedId) {
      setStatus("Elegí un hechizo de la lista o creá uno nuevo.");
      return;
    }
    sendAdminSpellsRequest({ action: "update", id: selectedId, def: buildBodyFromFields() });
  }, [mode, newId, selectedId, buildBodyFromFields]);

  const remove = useCallback(() => {
    if (!selectedId || mode === "create") return;
    if (!window.confirm(`¿Eliminar hechizo "${selectedId}"? Se limpiarán clases y barras.`)) return;
    sendAdminSpellsRequest({ action: "delete", id: selectedId });
    setSelectedId(null);
  }, [selectedId, mode]);

  const resetAll = useCallback(() => {
    if (!window.confirm("¿Restaurar todos los hechizos al default del shared? Se perderán los custom.")) return;
    sendAdminSpellsRequest({ action: "resetDefaults" });
    setSelectedId(null);
  }, []);

  const groundIds = useMemo(() => Object.keys(GROUND_EFFECT_REGISTRY).sort(), []);

  return (
    <div style={s.wrap}>
      <div style={s.toolbar}>
        <input
          type="search"
          placeholder="Buscar por id o nombre…"
          style={s.search}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button type="button" style={s.btn} onClick={() => sendAdminSpellsRequest({ action: "list" })}>
          Refrescar
        </button>
        <button type="button" style={s.btnPrimary} onClick={startCreate}>
          Nuevo
        </button>
        <button type="button" style={s.btnDanger} onClick={resetAll}>
          Reset catálogo
        </button>
      </div>

      <div style={s.split}>
        <div style={s.list}>
          {filtered.map((sp) => (
            <button
              key={sp.id}
              type="button"
              style={{
                ...s.row,
                ...(selectedId === sp.id && mode === "pick" ? s.rowOn : {}),
              }}
              onClick={() => loadSpell(sp)}
            >
              <span style={s.rowTitle}>{sp.name}</span>
              <span style={s.rowMeta}>{sp.id}</span>
            </button>
          ))}
        </div>

        <div style={s.form}>
          {mode === "create" ? (
            <label style={s.lbl}>
              Id interno (estable)
              <input style={s.input} value={newId} onChange={(e) => setNewId(e.target.value)} />
            </label>
          ) : (
            <p style={s.editing}>
              Editando: <strong>{selectedId ?? "—"}</strong>
            </p>
          )}

          <label style={s.lbl}>
            Nombre visible
            <input style={s.input} value={fields.name} onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))} />
          </label>

          <label style={s.lbl}>
            Categoría UI
            <select
              style={s.input}
              value={fields.uiCategory}
              onChange={(e) =>
                setFields((f) => ({ ...f, uiCategory: e.target.value as SpellUiCategory }))
              }
            >
              {SPELL_UI_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label style={s.lbl}>
            Descripción
            <textarea
              style={{ ...s.input, minHeight: 56, resize: "vertical" as const }}
              value={fields.description}
              onChange={(e) => setFields((f) => ({ ...f, description: e.target.value }))}
            />
          </label>

          <label style={s.lbl}>
            Objetivo
            <select
              style={s.input}
              value={fields.targetType}
              onChange={(e) =>
                setFields((f) => ({ ...f, targetType: e.target.value as SpellTargetType }))
              }
            >
              {TARGETS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <div style={s.grid2}>
            <label style={s.lbl}>
              Maná (vacío = 0)
              <input style={s.input} value={fields.manaCost} onChange={(e) => setFields((f) => ({ ...f, manaCost: e.target.value }))} />
            </label>
            <label style={s.lbl}>
              Cooldown ms
              <input style={s.input} value={fields.cooldownMs} onChange={(e) => setFields((f) => ({ ...f, cooldownMs: e.target.value }))} />
            </label>
            <label style={s.lbl}>
              Rango
              <input style={s.input} value={fields.range} onChange={(e) => setFields((f) => ({ ...f, range: e.target.value }))} />
            </label>
            <label style={s.lbl}>
              Radio (suelo AoE)
              <input style={s.input} value={fields.radius} onChange={(e) => setFields((f) => ({ ...f, radius: e.target.value }))} />
            </label>
            <label style={s.lbl}>
              Daño
              <input style={s.input} value={fields.damage} onChange={(e) => setFields((f) => ({ ...f, damage: e.target.value }))} />
            </label>
            <label style={s.lbl}>
              Duración status ms
              <input
                style={s.input}
                value={fields.statusDurationMs}
                onChange={(e) => setFields((f) => ({ ...f, statusDurationMs: e.target.value }))}
              />
            </label>
          </div>

          <label style={s.lbl}>
            Estado aplicado
            <select
              style={s.input}
              value={fields.appliesStatus}
              onChange={(e) =>
                setFields((f) => ({
                  ...f,
                  appliesStatus: e.target.value as "" | "immobilize" | "slow",
                }))
              }
            >
              {STATUSES.map((st) => (
                <option key={st || "none"} value={st}>
                  {st || "(ninguno)"}
                </option>
              ))}
            </select>
          </label>

          <label style={s.check}>
            <input
              type="checkbox"
              checked={fields.cleansesDebuffs}
              onChange={(e) => setFields((f) => ({ ...f, cleansesDebuffs: e.target.checked }))}
            />
            Remueve debuffs (Remover)
          </label>

          <label style={s.lbl}>
            Zona persistente (id en registry de suelo)
            <select
              style={s.input}
              value={fields.spawnZone}
              onChange={(e) => setFields((f) => ({ ...f, spawnZone: e.target.value }))}
            >
              <option value="">(ninguna — usar daño/status en área)</option>
              {groundIds.map((gid) => (
                <option key={gid} value={gid}>
                  {gid}
                </option>
              ))}
            </select>
          </label>

          <div style={s.actions}>
            <button type="button" style={s.btnPrimary} onClick={save}>
              {mode === "create" ? "Crear" : "Guardar cambios"}
            </button>
            {mode === "pick" && selectedId ? (
              <button type="button" style={s.btnDanger} onClick={remove}>
                Eliminar
              </button>
            ) : null}
          </div>
          {status ? <p style={s.status}>{status}</p> : null}
        </div>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  wrap: { display: "flex", flexDirection: "column", gap: 10, minHeight: 280 },
  toolbar: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" },
  search: {
    flex: 1,
    minWidth: 140,
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #353550",
    background: "#0d0d18",
    color: "#eee",
    fontSize: 12,
  },
  split: { display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.2fr)", gap: 12, minHeight: 240 },
  list: {
    overflowY: "auto",
    maxHeight: 360,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    paddingRight: 4,
  },
  row: {
    textAlign: "left",
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(0,0,0,0.25)",
    color: "#ddd",
    cursor: "pointer",
  },
  rowOn: { borderColor: "rgba(105, 219, 124, 0.5)", background: "rgba(105, 219, 124, 0.08)" },
  rowTitle: { display: "block", fontWeight: 700, fontSize: 12 },
  rowMeta: { display: "block", fontSize: 10, color: "#888", fontFamily: "ui-monospace, monospace" },
  form: { display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", maxHeight: 400 },
  editing: { margin: 0, fontSize: 12, color: "#aaa" },
  lbl: { display: "flex", flexDirection: "column", gap: 4, fontSize: 11, color: "#bbb" },
  input: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #353550",
    background: "#0d0d18",
    color: "#eee",
    fontSize: 12,
  },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  check: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#ccc" },
  actions: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 },
  btn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #454560",
    background: "#1a1a2e",
    color: "#ccc",
    cursor: "pointer",
    fontSize: 11,
    fontWeight: 600,
  },
  btnPrimary: {
    padding: "6px 14px",
    borderRadius: 8,
    border: "none",
    background: "#2d8a5c",
    color: "#fff",
    cursor: "pointer",
    fontSize: 11,
    fontWeight: 700,
  },
  btnDanger: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #6b3030",
    background: "#2a1818",
    color: "#ffb4b4",
    cursor: "pointer",
    fontSize: 11,
    fontWeight: 600,
  },
  status: { margin: "4px 0 0", fontSize: 11, color: "#c9c9e8" },
};
