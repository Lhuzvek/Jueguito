const n = (v: string | undefined, fallback: number) =>
  v === undefined ? fallback : Number.parseInt(v, 10);

export const config = {
  port: n(process.env.PORT, 3333),
  /** Secreto solo para desarrollo; en producción usar env segura */
  jwtSecret: process.env.JWT_DEV_SECRET ?? "dev-only-change-me-in-production",
  /** Usuarios de prueba (mock). El accountId de admin debe ser el mismo que `DEV_ADMIN_ACCOUNT_ID` en shared (panel de balance). */
  devUsers: [
    { username: "test",  password: "test123",  accountId: "account-test-1" },
    { username: "admin", password: "admin123", accountId: "account-admin-1" },
  ],
} as const;
