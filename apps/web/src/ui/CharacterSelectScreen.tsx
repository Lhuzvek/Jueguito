import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import type { CharacterListItem } from "../net/connection";

interface Props {
  characters: CharacterListItem[];
  classOptions: Array<{ id: string; name: string }>;
  busy: boolean;
  onCreate: (name: string, classId: string) => void;
  onEnter: (characterId: string) => void;
  onLogout: () => void;
}

export function CharacterSelectScreen({
  characters,
  classOptions,
  busy,
  onCreate,
  onEnter,
  onLogout,
}: Props) {
  const [name, setName] = useState("");
  const [classId, setClassId] = useState<string>(classOptions[0]?.id ?? "warrior");
  const canCreate = name.trim().length >= 3 && classId.length > 0 && !busy;
  const classNameById = useMemo(() => new Map(classOptions.map((c) => [c.id, c.name])), [classOptions]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canCreate) return;
    onCreate(name.trim(), classId);
    setName("");
  }

  return (
    <div style={s.backdrop}>
      <div style={s.card}>
        <h1 style={s.title}>Seleccionar personaje</h1>
        <button type="button" style={s.logoutBtn} onClick={onLogout}>
          Logout
        </button>

        <div style={s.list}>
          {characters.length === 0 ? <div style={s.empty}>Sin personajes todavía.</div> : null}
          {characters.map((c) => (
            <div key={c.id} style={s.row}>
              <div>
                <div style={s.rowName}>{c.name}</div>
                <div style={s.rowMeta}>{classNameById.get(c.classId) ?? c.classId}</div>
              </div>
              <button type="button" style={s.enterBtn} disabled={busy} onClick={() => onEnter(c.id)}>
                Entrar
              </button>
            </div>
          ))}
        </div>

        <form style={s.createBox} onSubmit={onSubmit}>
          <div style={s.subTitle}>Crear personaje</div>
          <input
            style={s.input}
            placeholder="Nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
          />
          <select style={s.input} value={classId} onChange={(e) => setClassId(e.target.value)} disabled={busy}>
            {classOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button type="submit" style={s.createBtn} disabled={!canCreate}>
            Crear
          </button>
        </form>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  backdrop: { display: "grid", placeItems: "center", minHeight: "100vh", background: "#0a0a14", padding: 16 },
  card: { width: 520, maxWidth: "100%", background: "#16162a", border: "1px solid #2a2a44", borderRadius: 12, padding: 16, position: "relative" },
  title: { margin: 0, color: "#eee", fontSize: 20 },
  logoutBtn: { position: "absolute", right: 16, top: 16, padding: "4px 8px", background: "#25253a", color: "#ccc", border: "1px solid #3a3a56", borderRadius: 6, cursor: "pointer" },
  list: { marginTop: 12, display: "flex", flexDirection: "column", gap: 8, maxHeight: 240, overflowY: "auto" },
  empty: { color: "#8080a0", fontSize: 13 },
  row: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", border: "1px solid #2f2f4d", borderRadius: 8, background: "#111124" },
  rowName: { color: "#f1f3f5", fontWeight: 700 },
  rowMeta: { color: "#8f8faf", fontSize: 12 },
  enterBtn: { padding: "6px 10px", borderRadius: 6, border: "none", background: "#4ecca3", color: "#0a0a14", fontWeight: 700, cursor: "pointer" },
  createBox: { marginTop: 14, borderTop: "1px solid #2f2f4d", paddingTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8 },
  subTitle: { gridColumn: "1 / -1", color: "#b6b6ce", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6 },
  input: { padding: "8px 10px", borderRadius: 6, border: "1px solid #333", background: "#0e0e1c", color: "#eee" },
  createBtn: { padding: "8px 12px", borderRadius: 6, border: "none", background: "#4ecca3", color: "#0a0a14", fontWeight: 700, cursor: "pointer" },
};

