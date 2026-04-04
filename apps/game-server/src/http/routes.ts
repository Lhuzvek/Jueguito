import type { Express } from "express";
import { signAccessToken } from "../auth/tokens.js";
import type { Logger } from "pino";
import { defaultEquippedSpellSlots } from "@ao-web/shared";
import {
  createAccount,
  createCharacterForAccount,
  getAccountById,
  getAccountByUsername,
  listCharactersForAccount,
  verifyPassword,
} from "../persistence/authDb.js";
import { getRuntimeClassDef, getPlayerClassCatalog, hasRuntimeClass } from "../runtimeClasses.js";
import { scaledMaxHp, scaledMaxMana } from "../classScaling.js";
import { verifyAccessToken } from "../auth/tokens.js";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;
const CHAR_NAME_RE = /^[a-zA-Z0-9_]{3,18}$/;
const MAX_CHARACTERS_PER_ACCOUNT = 8;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_ATTEMPTS = 20;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function parseAuthHeader(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const [prefix, token] = authHeader.split(" ");
  if (prefix !== "Bearer" || !token) return null;
  return token;
}

function consumeRateLimit(scope: string, key: string): boolean {
  const now = Date.now();
  const id = `${scope}:${key}`;
  const hit = rateBuckets.get(id);
  if (!hit || now >= hit.resetAt) {
    rateBuckets.set(id, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (hit.count >= RATE_MAX_ATTEMPTS) return false;
  hit.count += 1;
  return true;
}

export function registerHttpRoutes(app: Express, log: Logger): void {
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", service: "game-server" });
  });

  app.get("/api/v1/classes/catalog", (_req, res) => {
    res.status(200).json({ classes: getPlayerClassCatalog() });
  });

  app.post("/api/v1/auth/register", (req, res) => {
    const body = req.body as { username?: string; password?: string };
    const ip = req.ip ?? "unknown";
    if (!consumeRateLimit("register", ip)) {
      res.status(429).json({ error: "RATE_LIMIT", message: "Demasiados intentos. Reintenta en 1 minuto." });
      return;
    }
    const username = normalizeUsername(body.username ?? "");
    const password = body.password ?? "";
    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: "INVALID_USERNAME", message: "Username inválido (3-24, letras/números/_)." });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: "INVALID_PASSWORD", message: "Password inválido (8-128 caracteres)." });
      return;
    }
    if (getAccountByUsername(username)) {
      res.status(409).json({ error: "USERNAME_TAKEN", message: "Ese username ya existe." });
      return;
    }
    const account = createAccount(username, password, "player");
    const accessToken = signAccessToken({ sub: account.id, role: account.role, scope: "game:connect" });
    log.info({ accountId: account.id, username }, "account registered");
    res.status(201).json({
      accessToken,
      tokenType: "Bearer",
      expiresIn: 3600,
      account: { id: account.id, username: account.username, role: account.role },
    });
  });

  app.post("/api/v1/auth/login", (req, res) => {
    const body = req.body as { username?: string; password?: string };
    const ip = req.ip ?? "unknown";
    if (!consumeRateLimit("login", ip)) {
      res.status(429).json({ error: "RATE_LIMIT", message: "Demasiados intentos. Reintenta en 1 minuto." });
      return;
    }
    const username = normalizeUsername(body.username ?? "");
    const password = body.password ?? "";
    const account = getAccountByUsername(username);
    if (!account || !verifyPassword(password, account.passwordHash)) {
      log.warn({ username }, "login: credenciales inválidas");
      res.status(401).json({
        error: "INVALID_CREDENTIALS",
        message: "Usuario o contraseña incorrectos",
      });
      return;
    }
    const accessToken = signAccessToken({
      sub: account.id,
      role: account.role,
      scope: "game:connect",
    });
    log.info({ accountId: account.id, username: account.username, role: account.role }, "login OK");

    res.status(200).json({
      accessToken,
      tokenType: "Bearer",
      expiresIn: 3600,
      account: { id: account.id, username: account.username, role: account.role },
    });
  });

  app.get("/api/v1/characters", (req, res) => {
    const token = parseAuthHeader(req.header("authorization"));
    if (!token) {
      res.status(401).json({ error: "AUTH_REQUIRED", message: "Falta token Bearer." });
      return;
    }
    try {
      const claims = verifyAccessToken(token);
      const account = getAccountById(claims.sub);
      if (!account) {
        res.status(401).json({ error: "INVALID_ACCOUNT", message: "Cuenta inválida." });
        return;
      }
      res.status(200).json({
        characters: listCharactersForAccount(account.id),
      });
    } catch {
      res.status(401).json({ error: "TOKEN_INVALID", message: "Token inválido." });
    }
  });

  app.post("/api/v1/characters", (req, res) => {
    const token = parseAuthHeader(req.header("authorization"));
    if (!token) {
      res.status(401).json({ error: "AUTH_REQUIRED", message: "Falta token Bearer." });
      return;
    }
    const body = req.body as { name?: string; classId?: string };
    const name = (body.name ?? "").trim();
    const classId = (body.classId ?? "").trim();
    if (!CHAR_NAME_RE.test(name)) {
      res.status(400).json({ error: "INVALID_NAME", message: "Nombre inválido (3-18, letras/números/_)." });
      return;
    }
    if (!hasRuntimeClass(classId)) {
      res.status(400).json({ error: "INVALID_CLASS", message: "Clase inválida." });
      return;
    }
    try {
      const claims = verifyAccessToken(token);
      const account = getAccountById(claims.sub);
      if (!account) {
        res.status(401).json({ error: "INVALID_ACCOUNT", message: "Cuenta inválida." });
        return;
      }
      const existing = listCharactersForAccount(account.id);
      if (existing.length >= MAX_CHARACTERS_PER_ACCOUNT) {
        res.status(400).json({ error: "CHAR_LIMIT", message: `Máximo ${MAX_CHARACTERS_PER_ACCOUNT} personajes.` });
        return;
      }
      const classDef = getRuntimeClassDef(classId);
      const maxHp = scaledMaxHp(classId);
      const maxMana = scaledMaxMana(classId);
      const char = createCharacterForAccount({
        accountId: account.id,
        name,
        classId,
        hp: maxHp,
        maxHp,
        mana: maxMana,
        maxMana,
        equippedSpellSlots: defaultEquippedSpellSlots(classDef.allowedSpellIds),
      });
      res.status(201).json({
        character: { id: char.id, name: char.name, classId: char.classId, createdAt: char.createdAt },
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("UNIQUE")) {
        res.status(409).json({ error: "NAME_TAKEN", message: "Ese nombre ya existe." });
        return;
      }
      res.status(401).json({ error: "TOKEN_INVALID", message: "Token inválido." });
    }
  });

  app.post("/api/v1/auth/logout", (_req, res) => {
    res.status(204).end();
  });
}
