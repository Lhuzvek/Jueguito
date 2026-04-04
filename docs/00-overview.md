# 00 - Overview

## Qué es este proyecto

`ao-web` es un juego online con cliente web y servidor en Node.js.
El cliente renderiza gameplay en tiempo real y la lógica autoritativa vive en el servidor.

Actualmente combina:

- Autenticación y gestión de cuenta/personajes por HTTP.
- Sesión de juego en tiempo real por WebSocket.
- Persistencia de cuentas/personajes en SQLite.
- Herramientas admin para balance, clases y hechizos runtime.

## Stack tecnológico real

- Frontend: `React` + `Vite` + `TypeScript` + `PixiJS`.
- Backend: `Node.js` + `Express` + `ws` + `TypeScript`.
- Validación de protocolo y contratos: `zod` en `@ao-web/shared`.
- Autenticación: `JWT` (`jsonwebtoken`).
- Password hashing: `bcryptjs`.
- Base de datos: `better-sqlite3` (archivo SQLite local).
- Logging server: `pino`.

## Qué está implementado hoy

- Registro y login de cuenta (`/api/v1/auth/register`, `/api/v1/auth/login`).
- Roles de cuenta (`player` / `admin`) persistidos en DB y usados server-side.
- Listado/creación de personajes por cuenta (`/api/v1/characters`).
- Flujo de selección de personaje en frontend antes de `game.enter`.
- `session.connect` por WS con token JWT y validación de claims + cuenta existente.
- `game.enter` validando ownership del personaje.
- Persistencia de estado básico del personaje al desconectar (`classId`, HP/Mana, loadout).
- Gameplay server authoritative para movimiento, chat, combate, spells, cooldowns y recursos.
- Paneles admin con validación server-side por rol.

## Estado actual y observaciones

- La base de auth/personajes está integrada al flujo principal.
- Hay deuda operativa normal de un alpha (logout sin revocación, rate limit en memoria, etc.; ver `docs/10-roadmap.md`).
- El sistema está listo para iterar hacia features MMORPG más profundas sin rehacer la base de auth.
