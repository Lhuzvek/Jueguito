const isProd = process.env.NODE_ENV === "production";

const parsePort = (v: string | undefined, fallback: number): number => {
  if (v === undefined || v === "") return fallback;
  const n = Number.parseInt(v, 10);
  if (!Number.isFinite(n) || n < 1 || n > 65535) {
    console.error(`Invalid PORT: ${v}`);
    process.exit(1);
  }
  return n;
};

const parseJwtSecret = (): string => {
  const s = process.env.JWT_SECRET;
  if (isProd) {
    if (!s || s.length < 32) {
      console.error(
        "In production, JWT_SECRET must be set and at least 32 characters (use a long random string).",
      );
      process.exit(1);
    }
    return s;
  }
  return s ?? "change-me-dev-secret";
};

const parseCorsOrigins = (): string[] => {
  const fromEnv =
    process.env.CORS_ORIGINS?.split(",")
      .map((o) => o.trim())
      .filter(Boolean) ?? [];
  const devDefaults = ["http://localhost:5173", "http://127.0.0.1:5173"];

  if (isProd) {
    if (fromEnv.length === 0) {
      console.error(
        "In production, set CORS_ORIGINS to a comma-separated list of frontend origins (e.g. https://your-app.vercel.app).",
      );
      process.exit(1);
    }
    return fromEnv;
  }
  return [...new Set([...devDefaults, ...fromEnv])];
};

const jwtSecret = parseJwtSecret();
const corsOrigins = parseCorsOrigins();

if (isProd && (process.env.SEED_ADMIN_PASSWORD ?? "admin123") === "admin123") {
  console.warn(
    "[security] SEED_ADMIN_PASSWORD is still the default; set a strong password in production.",
  );
}

export const config = {
  port: parsePort(process.env.PORT, 3333),
  jwtSecret,
  sqlitePath: process.env.SQLITE_PATH ?? "./data/ao-alpha.sqlite",
  seedAdminUsername: process.env.SEED_ADMIN_USERNAME ?? "admin",
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? "admin123",
  /** Railway / reverse proxies: set TRUST_PROXY=1 for correct client IP (rate limits). */
  trustProxy: process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true",
  corsOrigins,
} as const;
