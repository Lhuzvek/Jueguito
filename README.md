# AO Web — monorepo base

Stack: **pnpm** workspaces, **TypeScript estricto**, `@ao-web/shared` (Zod), `apps/game-server` (Express + `ws` + JWT mock), `apps/web` (Vite + React + PixiJS).

## Requisitos

- **Node.js** 20+
- **pnpm** 9 (`corepack enable` luego `corepack prepare pnpm@9.15.0 --activate`, o instalación global de pnpm)

Si `pnpm` no está en el PATH, desde la raíz del repo:

```bash
corepack enable
corepack prepare pnpm@9.15.0 --activate
```

## Instalación

```bash
cd ao-web
pnpm install
```

## Desarrollo

```bash
pnpm dev
```

Esto compila `packages/shared` una vez, luego levanta en paralelo:

- `tsup --watch` en `@ao-web/shared`
- `tsx watch` en `@ao-web/game-server` (puerto **3333**)
- `vite` en `@ao-web/web` (puerto **5173**)

### Variables

- `JWT_DEV_SECRET` — secreto para firmar JWT (opcional; por defecto valor de desarrollo en código).
- `PORT` — puerto del game-server (default `3333`).
- `VITE_API_BASE` — origen del API para el frontend (default `http://localhost:3333`).

## Endpoints útiles

| URL | Descripción |
|-----|-------------|
| `GET /health` | Salud del servidor |
| `POST /api/v1/auth/login` | Login mock (`test` / `test123`) |
| `WS /v0/ws` | WebSocket protocolo v0 |

## Login mock

Body JSON: `{ "username": "test", "password": "test123" }`  
Respuesta: `{ "accessToken", "tokenType", "expiresIn" }`

Personaje stub para `game.enter`: **`char-dev-1`**

## Protocolo

Ver `packages/shared/src/protocol/v0/` — `schemaVersion: 0`, envelope con `type` y `payload`.
