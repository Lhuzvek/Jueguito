import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactElement } from "react";
import type { RuntimeClassEntry } from "@ao-web/shared";
import {
  getLastAdminClassesResponse,
  subscribeAdminClassesResponse,
} from "../net/adminClassesClientStore";
import { sendAdminClassesRequest } from "../net/connection";
import { getClientSpellIdsSorted, getSpellDefClient, subscribeSpellCatalog } from "../net/spellCatalogStore";
import { getSpellAlphaPresentation } from "./spellUiAlpha";

interface Props {
  /** When true, panel tab is visible — refresh list from server. */
  active: boolean;
}

const emptyForm = (): Omit<RuntimeClassEntry, "id"> => ({
  name: "",
  maxHp: 400,
  maxMana: 2000,
  meleeDamage: 200,
  magicDamageBonus: 0,
  canUseRanged: false,
  allowedSpellIds: [...getClientSpellIdsSorted()],
});

export function AdminClassesSection({ active }: Props): ReactElement {
  const [classes, setClasses] = useState<RuntimeClassEntry[]>([]);
  const [online, setOnline] = useState<{ entityId: string; name: string; classId: string }[]>([]);
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState<"edit" | "create">("edit");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newClassId, setNewClassId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [assignEntityId, setAssignEntityId] = useState("");
  const [assignClassId, setAssignClassId] = useState("");
  const [, setSpellCatRev] = useState(0);

  const applySnapshot = useCallback(() => {
    const snap = getLastAdminClassesResponse();
    if (snap?.ok) {
      setClasses(snap.classes);
      setOnline(snap.onlinePlayers);
    }
  }, []);

  useEffect(() => {
    return subscribeAdminClassesResponse((msg) => {
      if (msg.ok) {
        setClasses(msg.classes);
        setOnline(msg.onlinePlayers);
        setStatus("Sincronizado (RAM servidor).");
      } else {
        setStatus(`Error: ${msg.message} (${msg.code})`);
      }
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    sendAdminClassesRequest({ action: "list" });
    applySnapshot();
  }, [active, applySnapshot]);

  useEffect(() => subscribeSpellCatalog(() => setSpellCatRev((n) => n + 1)), []);

  const selectClass = useCallback((id: string) => {
    const row = classes.find((c) => c.id === id);
    if (!row) return;
    setMode("edit");
    setSelectedId(id);
    setForm({
      name: row.name,
      maxHp: row.maxHp,
      maxMana: row.maxMana,
      meleeDamage: row.meleeDamage,
      magicDamageBonus: row.magicDamageBonus,
      canUseRanged: row.canUseRanged,
      allowedSpellIds: [...row.allowedSpellIds],
    });
  }, [classes]);

  const startCreate = useCallback(() => {
    setMode("create");
    setSelectedId(null);
    setNewClassId("");
    setForm(emptyForm());
  }, []);

  const save = useCallback(() => {
    if (mode === "create") {
      const id = newClassId.trim();
      if (!/^[a-zA-Z0-9_-]+$/.test(id) || id.length > 48) {
        setStatus("Id inválido (1–48, letras, números, _ -)");
        return;
      }
      sendAdminClassesRequest({
        action: "create",
        id,
        def: {
          name: form.name.trim() || id,
          maxHp: form.maxHp,
          maxMana: form.maxMana,
          meleeDamage: form.meleeDamage,
          magicDamageBonus: form.magicDamageBonus,
          canUseRanged: form.canUseRanged,
          allowedSpellIds: [...form.allowedSpellIds],
        },
      });
      return;
    }
    if (!selectedId) {
      setStatus("Selecciona una clase o crea una nueva.");
      return;
    }
    sendAdminClassesRequest({
      action: "update",
      id: selectedId,
      patch: {
        name: form.name.trim() || selectedId,
        maxHp: form.maxHp,
        maxMana: form.maxMana,
        meleeDamage: form.meleeDamage,
        magicDamageBonus: form.magicDamageBonus,
        canUseRanged: form.canUseRanged,
        allowedSpellIds: [...form.allowedSpellIds],
      },
    });
  }, [form, mode, newClassId, selectedId]);

  const remove = useCallback(() => {
    if (!selectedId || mode !== "edit") return;
    if (!window.confirm(`¿Eliminar clase "${selectedId}"? (No debe haber jugadores conectados con esa clase.)`)) return;
    sendAdminClassesRequest({ action: "delete", id: selectedId });
    setSelectedId(null);
    setForm(emptyForm());
  }, [mode, selectedId]);

  const resetDefaults = useCallback(() => {
    if (!window.confirm("¿Restaurar clases por defecto del código? Se recalculan todos los jugadores online.")) return;
    sendAdminClassesRequest({ action: "resetDefaults" });
  }, []);

  const assign = useCallback(() => {
    if (!assignEntityId || !assignClassId) {
      setStatus("Elige jugador y clase para asignar.");
      return;
    }
    sendAdminClassesRequest({ action: "assignPlayer", entityId: assignEntityId, classId: assignClassId });
  }, [assignClassId, assignEntityId]);

  const classIdOptions = useMemo(() => classes.map((c) => c.id), [classes]);

  return (
    <div style={s.root}>
      <div style={s.toolbar}>
        <button type="button" style={s.btn} onClick={() => sendAdminClassesRequest({ action: "list" })}>
          Recargar lista
        </button>
        <button type="button" style={s.btn} onClick={startCreate}>
          Nueva clase
        </button>
        <button type="button" style={s.btnDanger} onClick={resetDefaults}>
          Reset clases
        </button>
      </div>

      <div style={s.row}>
        <label style={s.lbl}>
          Clases
          <select
            style={s.select}
            size={Math.min(8, Math.max(3, classes.length))}
            value={selectedId ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              if (v) selectClass(v);
            }}
          >
            <option value="">—</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} — {c.name}
              </option>
            ))}
          </select>
        </label>

        <div style={s.formCol}>
          {mode === "create" ? (
            <label style={s.lbl}>
              Id nueva clase
              <input
                style={s.input}
                value={newClassId}
                onChange={(e) => setNewClassId(e.target.value)}
                placeholder="ej. berserker"
                autoComplete="off"
              />
            </label>
          ) : null}

          <label style={s.lbl}>
            Nombre visible
            <input style={s.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </label>
          <label style={s.lbl}>
            Max HP (base, escala con balance)
            <input
              type="number"
              style={s.input}
              value={form.maxHp}
              onChange={(e) => setForm((f) => ({ ...f, maxHp: Number(e.target.value) || 1 }))}
            />
          </label>
          <label style={s.lbl}>
            Max maná (base)
            <input
              type="number"
              style={s.input}
              value={form.maxMana}
              onChange={(e) => setForm((f) => ({ ...f, maxMana: Number(e.target.value) || 1 }))}
            />
          </label>
          <label style={s.lbl}>
            Daño melee (base)
            <input
              type="number"
              style={s.input}
              value={form.meleeDamage}
              onChange={(e) => setForm((f) => ({ ...f, meleeDamage: Number(e.target.value) || 1 }))}
            />
          </label>
          <label style={s.lbl}>
            Bonus daño mágico (flat en spells)
            <input
              type="number"
              style={s.input}
              value={form.magicDamageBonus}
              onChange={(e) => setForm((f) => ({ ...f, magicDamageBonus: Number(e.target.value) || 0 }))}
            />
          </label>
          <label style={s.checkRow}>
            <input
              type="checkbox"
              checked={form.canUseRanged}
              onChange={(e) => setForm((f) => ({ ...f, canUseRanged: e.target.checked }))}
            />
            <span>Puede usar ataque a distancia</span>
          </label>

          <label style={s.lbl}>
            Hechizos permitidos (spellbook)
            <div style={s.spellPick}>
              {getClientSpellIdsSorted().map((sid) => {
                const def = getSpellDefClient(sid);
                const label = def ? getSpellAlphaPresentation(sid, def).displayName : sid;
                return (
                  <label key={sid} style={s.spellChk}>
                    <input
                      type="checkbox"
                      checked={form.allowedSpellIds.includes(sid)}
                      onChange={() => {
                        setForm((f) => {
                          const set = new Set(f.allowedSpellIds);
                          if (set.has(sid)) set.delete(sid);
                          else set.add(sid);
                          return { ...f, allowedSpellIds: [...set] };
                        });
                      }}
                    />
                    <span title={`id interno: ${sid}`}>{label}</span>
                  </label>
                );
              })}
            </div>
          </label>

          <div style={s.actions}>
            <button type="button" style={s.primary} onClick={save}>
              {mode === "create" ? "Crear" : "Guardar cambios"}
            </button>
            {mode === "edit" && selectedId ? (
              <button type="button" style={s.btnDanger} onClick={remove}>
                Eliminar
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div style={s.assignBox}>
        <h4 style={s.assignTitle}>Asignar clase a jugador conectado</h4>
        <div style={s.assignRow}>
          <label style={s.lbl}>
            Jugador
            <select style={s.select} value={assignEntityId} onChange={(e) => setAssignEntityId(e.target.value)}>
              <option value="">—</option>
              {online.map((p) => (
                <option key={p.entityId} value={p.entityId}>
                  {p.name} ({p.entityId.slice(0, 8)}…) — {p.classId}
                </option>
              ))}
            </select>
          </label>
          <label style={s.lbl}>
            Clase
            <select style={s.select} value={assignClassId} onChange={(e) => setAssignClassId(e.target.value)}>
              <option value="">—</option>
              {classIdOptions.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          <button type="button" style={s.primary} onClick={assign}>
            Aplicar ahora
          </button>
        </div>
      </div>

      {status ? <p style={s.status}>{status}</p> : null}
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { display: "flex", flexDirection: "column", gap: 12 },
  toolbar: { display: "flex", flexWrap: "wrap", gap: 8 },
  btn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #454560",
    background: "#1a1a2e",
    color: "#ccc",
    cursor: "pointer",
    fontSize: 11,
  },
  btnDanger: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #663344",
    background: "#2a1520",
    color: "#ff9e9e",
    cursor: "pointer",
    fontSize: 11,
  },
  row: { display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" },
  formCol: { flex: "1 1 200px", display: "flex", flexDirection: "column", gap: 8 },
  lbl: { display: "flex", flexDirection: "column", gap: 4, fontSize: 11, color: "#bbb" },
  input: {
    padding: "6px 8px",
    borderRadius: 8,
    border: "1px solid #353550",
    background: "#0d0d18",
    color: "#eee",
    fontSize: 13,
  },
  select: {
    padding: "6px 8px",
    borderRadius: 8,
    border: "1px solid #353550",
    background: "#0d0d18",
    color: "#eee",
    fontSize: 12,
    minWidth: 160,
  },
  checkRow: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#ccc", marginTop: 4 },
  spellPick: {
    maxHeight: 140,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: "6px 0",
    borderTop: "1px solid #333",
  },
  spellChk: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 11,
    color: "#aaa",
    cursor: "pointer",
  },
  actions: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 },
  primary: {
    padding: "8px 12px",
    borderRadius: 8,
    border: "none",
    background: "#2d6a8a",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
    fontSize: 12,
  },
  assignBox: {
    marginTop: 8,
    paddingTop: 12,
    borderTop: "1px solid #2a2a44",
  },
  assignTitle: { margin: "0 0 8px", fontSize: 12, color: "#9b9bcb", textTransform: "uppercase", letterSpacing: 1 },
  assignRow: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" },
  status: { margin: 0, fontSize: 11, color: "#c9c9e8" },
};
