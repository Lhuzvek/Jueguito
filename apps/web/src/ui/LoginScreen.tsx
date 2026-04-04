import { useState, type CSSProperties, type FormEvent } from "react";

interface Props {
  onLogin: (username: string, password: string) => void;
  onRegister: (username: string, password: string) => void;
  connState: string;
}

export function LoginScreen({ onLogin, onRegister, connState }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "login") onLogin(username, password);
    else onRegister(username, password);
  }

  const isLoading = connState === "connecting";

  return (
    <div style={s.backdrop}>
      <div style={s.card}>
        <div style={s.logo}>Agite</div>
        <h1 style={s.title}>Agite Online</h1>
        <p style={s.subtitle}>Acceso de cuenta</p>

        {connState === "error" && (
          <div style={s.errorBanner}>Error de autenticación. Revisa credenciales o servidor.</div>
        )}

        <div style={s.classBtns}>
          <button type="button" style={{ ...s.classBtn, ...(mode === "login" ? s.classBtnOn : {}) }} onClick={() => setMode("login")}>
            Login
          </button>
          <button type="button" style={{ ...s.classBtn, ...(mode === "register" ? s.classBtnOn : {}) }} onClick={() => setMode("register")}>
            Registro
          </button>
        </div>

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
          <button type="submit" style={s.button} disabled={isLoading}>
            {isLoading ? "Procesando..." : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        </form>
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
  classBtns: {
    display: "flex",
    gap: 6,
    marginBottom: 12,
  },
  classBtn: {
    flex: 1,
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
};
