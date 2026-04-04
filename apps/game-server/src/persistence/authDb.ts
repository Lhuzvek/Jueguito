import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import type { Logger } from "pino";
import { randomUUID } from "node:crypto";
import type { EquippedSpellSlots } from "@ao-web/shared";
import { equippedSpellSlotsSchema } from "@ao-web/shared";

export type AccountRole = "player" | "admin";

export interface AccountRow {
  id: string;
  username: string;
  passwordHash: string;
  role: AccountRole;
  createdAt: string;
}

export interface CharacterRow {
  id: string;
  accountId: string;
  name: string;
  classId: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  equippedSpellSlots: EquippedSpellSlots;
  createdAt: string;
}

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) throw new Error("DB not initialized");
  return db;
}

function parseSlots(json: string): EquippedSpellSlots {
  try {
    const raw = JSON.parse(json) as unknown;
    const parsed = equippedSpellSlotsSchema.safeParse(raw);
    if (parsed.success) return parsed.data;
  } catch {}
  return equippedSpellSlotsSchema.parse(Array(8).fill(null));
}

export function initAuthDb(dbPath: string, log: Logger): void {
  const abs = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  db = new Database(abs);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('player','admin')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL UNIQUE,
      class_id TEXT NOT NULL,
      hp INTEGER NOT NULL,
      max_hp INTEGER NOT NULL,
      mana INTEGER NOT NULL,
      max_mana INTEGER NOT NULL,
      equipped_spell_slots TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );
  `);
  log.info({ dbPath: abs }, "sqlite initialized");
}

export function getAccountByUsername(username: string): AccountRow | null {
  const row = getDb()
    .prepare("SELECT id, username, password_hash, role, created_at FROM accounts WHERE username = ?")
    .get(username) as
    | { id: string; username: string; password_hash: string; role: AccountRole; created_at: string }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function getAccountById(id: string): AccountRow | null {
  const row = getDb()
    .prepare("SELECT id, username, password_hash, role, created_at FROM accounts WHERE id = ?")
    .get(id) as
    | { id: string; username: string; password_hash: string; role: AccountRole; created_at: string }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function createAccount(username: string, password: string, role: AccountRole = "player"): AccountRow {
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const passwordHash = bcrypt.hashSync(password, 12);
  getDb()
    .prepare("INSERT INTO accounts (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, username, passwordHash, role, createdAt);
  return { id, username, passwordHash, role, createdAt };
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function ensureAdminAccount(username: string, password: string, log: Logger): void {
  const existing = getAccountByUsername(username);
  if (existing) {
    if (existing.role !== "admin") {
      getDb().prepare("UPDATE accounts SET role = 'admin' WHERE id = ?").run(existing.id);
      log.warn({ username }, "upgraded existing account to admin");
    }
    return;
  }
  createAccount(username, password, "admin");
  log.warn({ username }, "seeded initial admin account");
}

export function listCharactersForAccount(accountId: string): Array<{
  id: string;
  name: string;
  classId: string;
  createdAt: string;
}> {
  return getDb()
    .prepare(
      "SELECT id, name, class_id, created_at FROM characters WHERE account_id = ? ORDER BY datetime(created_at) ASC",
    )
    .all(accountId)
    .map((r: any) => ({
      id: r.id as string,
      name: r.name as string,
      classId: r.class_id as string,
      createdAt: r.created_at as string,
    }));
}

export function getCharacterById(characterId: string): CharacterRow | null {
  const row = getDb()
    .prepare(
      "SELECT id, account_id, name, class_id, hp, max_hp, mana, max_mana, equipped_spell_slots, created_at FROM characters WHERE id = ?",
    )
    .get(characterId) as any;
  if (!row) return null;
  return {
    id: row.id,
    accountId: row.account_id,
    name: row.name,
    classId: row.class_id,
    hp: row.hp,
    maxHp: row.max_hp,
    mana: row.mana,
    maxMana: row.max_mana,
    equippedSpellSlots: parseSlots(row.equipped_spell_slots),
    createdAt: row.created_at,
  };
}

export function createCharacterForAccount(input: {
  accountId: string;
  name: string;
  classId: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  equippedSpellSlots: EquippedSpellSlots;
}): CharacterRow {
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO characters
      (id, account_id, name, class_id, hp, max_hp, mana, max_mana, equipped_spell_slots, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.accountId,
      input.name,
      input.classId,
      input.hp,
      input.maxHp,
      input.mana,
      input.maxMana,
      JSON.stringify(input.equippedSpellSlots),
      createdAt,
    );
  return {
    id,
    accountId: input.accountId,
    name: input.name,
    classId: input.classId,
    hp: input.hp,
    maxHp: input.maxHp,
    mana: input.mana,
    maxMana: input.maxMana,
    equippedSpellSlots: input.equippedSpellSlots,
    createdAt,
  };
}

export function saveCharacterRuntime(input: {
  characterId: string;
  classId: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  equippedSpellSlots: EquippedSpellSlots;
}): void {
  getDb()
    .prepare(
      `UPDATE characters
       SET class_id = ?, hp = ?, max_hp = ?, mana = ?, max_mana = ?, equipped_spell_slots = ?
       WHERE id = ?`,
    )
    .run(
      input.classId,
      input.hp,
      input.maxHp,
      input.mana,
      input.maxMana,
      JSON.stringify(input.equippedSpellSlots),
      input.characterId,
    );
}

