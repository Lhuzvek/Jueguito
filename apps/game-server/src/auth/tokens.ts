import jwt from "jsonwebtoken";
import { config } from "../config.js";

export interface AccessTokenPayload {
  sub: string;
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

  if (!sub || !scope) {
    throw new Error("Invalid token claims");
  }

  return { sub, scope };
}
