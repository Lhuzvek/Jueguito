import type { Express } from "express";
import { signAccessToken } from "../auth/tokens.js";
import { config } from "../config.js";
import type { Logger } from "pino";

export function registerHttpRoutes(app: Express, log: Logger): void {
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", service: "game-server" });
  });

  app.post("/api/v1/auth/login", (req, res) => {
    const body = req.body as { username?: string; password?: string };

    const user = config.devUsers.find(
      (u) => u.username === body.username && u.password === body.password,
    );

    if (!user) {
      log.warn({ username: body.username }, "login mock: credenciales inválidas");
      res.status(401).json({
        error: "INVALID_CREDENTIALS",
        message: "Usuario o contraseña incorrectos (mock: test/test123 o admin/admin123)",
      });
      return;
    }

    const accessToken = signAccessToken({
      sub: user.accountId,
      scope: "game:connect",
    });

    log.info({ accountId: user.accountId, username: user.username }, "login mock: token emitido");

    res.status(200).json({
      accessToken,
      tokenType: "Bearer",
      expiresIn: 3600,
    });
  });
}
