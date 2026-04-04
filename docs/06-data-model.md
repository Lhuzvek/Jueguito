# 06 - Data Model

## Motor de persistencia

- SQLite vía `better-sqlite3`.
- Archivo configurable por `SQLITE_PATH` (default `./data/ao-alpha.sqlite`).
- Inicialización en `initAuthDb()` al boot del server.

## Tabla `accounts`

Definición real:

- `id TEXT PRIMARY KEY`
- `username TEXT NOT NULL UNIQUE`
- `password_hash TEXT NOT NULL`
- `role TEXT NOT NULL CHECK(role IN ('player','admin'))`
- `created_at TEXT NOT NULL`

### Uso por el sistema

- `id`: claim `sub` en JWT.
- `username`: login humano y uniqueness.
- `password_hash`: validación bcrypt.
- `role`: autorización admin server-side.

## Tabla `characters`

Definición real:

- `id TEXT PRIMARY KEY`
- `account_id TEXT NOT NULL` (FK a `accounts.id`)
- `name TEXT NOT NULL UNIQUE`
- `class_id TEXT NOT NULL`
- `hp INTEGER NOT NULL`
- `max_hp INTEGER NOT NULL`
- `mana INTEGER NOT NULL`
- `max_mana INTEGER NOT NULL`
- `equipped_spell_slots TEXT NOT NULL` (JSON)
- `created_at TEXT NOT NULL`

### Uso por el sistema

- `account_id`: ownership al validar `game.enter`.
- `class_id`: clase del personaje al entrar y al persistir.
- `hp/mana`: estado básico persistido de sesión.
- `equipped_spell_slots`: barra/hotkeys persistida.

## Integridad y saneo

- `equipped_spell_slots` se parsea y valida con schema shared (`equippedSpellSlotsSchema`).
- Al entrar al mundo se sanea loadout con spells permitidos de clase actual runtime.
- Si el loadout saneado queda vacío, se repone default.

## Seed de admin

Al iniciar server:

- `ensureAdminAccount(seedAdminUsername, seedAdminPassword)`
- si no existe, crea cuenta admin.
- si existe como `player`, la promociona a `admin`.

## Pendiente / a confirmar

- No hay migraciones versionadas formales todavía.
- No hay tabla de sesiones/tokens revocados.
- No persiste posición/mapa final del personaje.
