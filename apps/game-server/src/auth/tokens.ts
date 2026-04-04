import jwt from "jsonwebtoken";
import { config } from "../config.js";
import type { AccountRole } from "../persistence/authDb.js";

export interface AccessTokenPayload {
  sub: string;
  role: AccountRole;
  scope: "game:connect";
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: "1h",
    issuer: "ao-web-dev",
    audience: "ao-web-game",
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret, {
    issuer: "ao-web-dev",
    audience: "ao-web-game",
  });

  if (typeof decoded === "string" || !decoded || typeof decoded !== "object") {
    throw new Error("Invalid token payload");
  }

  const sub = "sub" in decoded && typeof decoded.sub === "string" ? decoded.sub : null;
  const scope = "scope" in decoded && decoded.scope === "game:connect" ? "game:connect" : null;
  const role = "role" in decoded && (decoded.role === "player" || decoded.role === "admin") ? decoded.role : null;

  if (!sub || !scope || !role) {
    throw new Error("Invalid token claims");
  }

  return { sub, scope, role };
}
