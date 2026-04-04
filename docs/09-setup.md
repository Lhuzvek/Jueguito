# 09 - Setup

## Requisitos

- Node.js 20+
- pnpm (workspace usa `pnpm@9.15.0`)

## Instalación

Desde `ao-web/`:

```bash
pnpm install
```

## Variables de entorno

## Server (`apps/game-server`)

- `PORT` (default `3333`; PaaS suele inyectarlo)
- `LOG_LEVEL` (default `info`)
- `JWT_SECRET` — en `NODE_ENV=production` es **obligatorio** y mínimo 32 caracteres; en dev puede omitirse (default inseguro solo local)
- `CORS_ORIGINS` — en producción **obligatorio**: orígenes permitidos separados por coma; en dev, si falta, se usan localhost de Vite y se pueden sumar más vía esta variable
- `TRUST_PROXY` — `1` o `true` detrás de reverse proxy (Railway, etc.)
- `SQLITE_PATH` (default `./data/ao-alpha.sqlite`; en producción usar volumen persistente)
- `SEED_ADMIN_USERNAME` (default `admin`)
- `SEED_ADMIN_PASSWORD` (default `admin123`)

Ver también `apps/game-server/.env.example`.

## Web (`apps/web`)

- `VITE_API_URL` — base URL del API; en build de producción es obligatoria si no hay default de dev
- `VITE_WS_URL` — opcional; si falta, se arma `ws`/`wss` + `/v0/ws` desde `VITE_API_URL`
- `VITE_API_BASE` — deprecado; mismo rol que `VITE_API_URL`

Ver `apps/web/.env.example`.

## Desarrollo local

En raíz del monorepo:

```bash
pnpm dev
```

Esto levanta:

- `@ao-web/shared` en watch
- `@ao-web/game-server` en watch
- `@ao-web/web` (Vite)

## Verificación rápida del flujo

1. Abrir web en `http://localhost:5173`.
2. Registrar cuenta.
3. Crear personaje.
4. Entrar con personaje al mundo.
5. Si cuenta admin (seed), validar paneles admin.

## Endpoints de smoke test

- `GET http://localhost:3333/health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/characters` (Bearer)

## Notas operativas

- Primera ejecución crea archivo SQLite y tablas automáticamente.
- En boot se asegura cuenta admin seed.
