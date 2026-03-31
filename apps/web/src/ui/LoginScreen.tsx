import { type PlayerClassId } from "@ao-web/shared";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";

interface ClassOption {
  id: string;
  name: string;
}

interface Props {
  onConnect: (username: string, password: string, classId: PlayerClassId) => void;
  connState: string;
  classOptions: ClassOption[];
}

export function LoginScreen({ onConnect, connState, classOptions }: Props) {
  const [username, setUsername] = useState("test");
  const [password, setPassword] = useState("test123");
  const [classId, setClassId] = useState<PlayerClassId>("warrior");

  useEffect(() => {
    if (classOptions.length === 0) return;
    if (!classOptions.some((o) => o.id === classId)) {
      setClassId(classOptions[0]!.id);
    }
  }, [classOptions, classId]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onConnect(username, password, classId);
  }

  const isLoading = connState === "connecting" || connState === "authenticated";

  return (
    <div style={s.backdrop}>
      <div style={s.card}>
        <div style={s.logo}>Agite</div>
        <h1 style={s.title}>Agite Online</h1>
        <p style={s.subtitle}>Entorno de desarrollo</p>

        {connState === "error" && (
          <div style={s.errorBanner}>Error de conexion. Verifica credenciales o servidor.</div>
        )}

        <form onSubmit={handleSubmit} style={s.form}>
          <label style={s.label}>
            <span style={s.labelText}>Usuario</span>
            <input
              style={s.input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              disabled={isLoading}
            />
          </label>
          <label style={s.label}>
            <span style={s.labelText}>Contrasena</span>
            <input
              style={s.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={isLoading}
            />
          </label>
          <div style={s.classRow}>
            <span style={s.labelText}>Clase</span>
            <div style={s.classBtns}>
              {classOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  style={{
                    ...s.classBtn,
                    ...(classId === opt.id ? s.classBtnOn : {}),
                  }}
                  disabled={isLoading}
                  onClick={() => setClassId(opt.id)}
                >
                  {opt.name}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" style={s.button} disabled={isLoading}>
            {isLoading ? "Conectando..." : "Entrar al mundo"}
          </button>
        </form>

        <p style={s.hint}>
          Cuentas de prueba: <code style={s.code}>test / test123</code> o <code style={s.code}>admin / admin123</code>
        </p>
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  backdrop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    background: "radial-gradient(ellipse at center, #141422 0%, #0a0a14 70%)",
    padding: 24,
  },
  card: {
    background: "#16162a",
    border: "1px solid #2a2a44",
    borderRadius: 16,
    padding: "48px 40px 36px",
    width: 380,
    maxWidth: "100%",
    textAlign: "center",
    boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
  },
  logo: {
    fontSize: 42,
    fontWeight: 900,
    letterSpacing: 6,
    color: "#4ecca3",
    marginBottom: 4,
    fontFamily: "system-ui, sans-serif",
  },
  title: {
    fontSize: 18,
    fontWeight: 600,
    color: "#ccc",
    margin: "4px 0 2px",
  },
  subtitle: {
    fontSize: 13,
    color: "#666",
    marginBottom: 28,
  },
  errorBanner: {
    background: "#2a1020",
    border: "1px solid #e94560",
    borderRadius: 8,
    padding: "10px 14px",
    color: "#ff6b6b",
    fontSize: 13,
    marginBottom: 16,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: 5,
    textAlign: "left",
  },
  labelText: {
    fontSize: 12,
    color: "#888",
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: 600,
  },
  classRow: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    textAlign: "left",
  },
  classBtns: {
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
  },
  classBtn: {
    flex: "1 1 30%",
    minWidth: 88,
    padding: "8px 6px",
    borderRadius: 8,
    border: "1px solid #333",
    background: "#0e0e1c",
    color: "#aaa",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  classBtnOn: {
    borderColor: "#4ecca3",
    color: "#4ecca3",
    background: "rgba(78,204,163,0.12)",
  },
  input: {
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #333",
    background: "#0e0e1c",
    color: "#eee",
    fontSize: 14,
    outline: "none",
    transition: "border-color 0.15s",
  },
  button: {
    marginTop: 8,
    padding: "12px 0",
    borderRadius: 8,
    border: "none",
    background: "#4ecca3",
    color: "#0a0a14",
    fontWeight: 700,
    fontSize: 15,
    cursor: "pointer",
    letterSpacing: 0.5,
    transition: "opacity 0.15s",
  },
  hint: {
    marginTop: 20,
    fontSize: 12,
    color: "#555",
  },
  code: {
    background: "#222",
    padding: "2px 6px",
    borderRadius: 4,
    color: "#aaa",
    fontSize: 11,
  },
};
