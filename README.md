# AO Web

Cliente web + servidor Node para un **juego online** con mundo compartido: autenticación real, varios personajes por cuenta y gameplay en tiempo real con **autoridad en el servidor**.

## Descripción

AO Web es un monorepo TypeScript pensado como base de un MMORPG liviano en el navegador. El cliente usa **React**, **Vite** y **PixiJS**; el servidor combina **Express** (HTTP) y **`ws`** (WebSocket). La lógica de combate, movimiento y validación de acciones corre en el servidor: el cliente envía intenciones y recibe el estado que el server considera válido.

## Features actuales

- **Auth real**: registro y login con contraseñas hasheadas (`bcryptjs`) y **JWT** para sesión.
- **Múltiples personajes** por cuenta (hasta 8), con nombre y clase elegibles según el catálogo del servidor.
- **Gameplay en tiempo real** por WebSocket (`session.connect`, `game.enter`, sync de mundo).
- **Sistema de clases y hechizos** con catálogo y loadout; el servidor valida hechizos y cooldowns.
- **Panel admin** (cuentas con rol `admin`) para balance, clases y hechizos en runtime vía mensajes WS.
- **Persistencia SQLite** (`better-sqlite3`) para cuentas, personajes y estado básico al desconectar.

## Arquitectura (resumen)

| Canal | Uso |
|--------|-----|
| **HTTP REST** | Registro, login, listado/creación de personajes, catálogo de clases, health check. |
| **WebSocket** (`/v0/ws`) | Autenticación de socket con el mismo JWT, entrada al mundo y todo el gameplay. |

El servidor es **autoritativo**: el cliente no decide resultados de combate ni movimiento válido por su cuenta; replica lo que el server emite.

Diagramas más detallados (Mermaid + notas para draw.io): **[`docs/diagrams/README.md`](docs/diagrams/README.md)**.

## Diagrama rápido

```mermaid
flowchart LR
  subgraph Cliente
    WEB["apps/web\nReact + Vite + PixiJS"]
  end
  subgraph Servidor
    API["apps/game-server\nExpress"]
    WS["Gameplay WS\n/v0/ws"]
  end
  DB[("SQLite\nbetter-sqlite3")]
  WEB -->|"HTTP REST\nauth + personajes"| API
  WEB -->|"WebSocket"| WS
  API --> DB
  WS --> DB
```

## Cómo correr el proyecto

### Requisitos

- **Node.js** 20+
- **pnpm** 9 (el repo fija `pnpm@9.15.0` en `packageManager`)

```bash
corepack enable
corepack prepare pnpm@9.15.0 --activate
```

### 1. Instalar dependencias

Desde la carpeta `ao-web/`:

```bash
pnpm install
```

### 2. Variables de entorno (recomendado antes del primer arranque)

En **desarrollo**, el server puede arrancar sin `JWT_SECRET` (usa un valor de solo dev). En **producción** (`NODE_ENV=production`) el server **exige** `JWT_SECRET` de al menos 32 caracteres y **`CORS_ORIGINS`** con el origen del frontend.

Ejemplos listos para copiar: `apps/game-server/.env.example` y `apps/web/.env.example`.

### 3. Levantar todo en desarrollo

```bash
pnpm dev
```

Esto:

1. Compila `@ao-web/shared` una vez y lo deja en watch.
2. Arranca **`@ao-web/game-server`** con `tsx watch` (puerto **3333** por defecto).
3. Arranca **`@ao-web/web`** con Vite (puerto **5173**).

- **Web**: http://localhost:5173  
- **API / health**: http://localhost:3333/health  
- **WebSocket**: `ws://localhost:3333/v0/ws`

### 4. Solo servidor o solo frontend (opcional)

```bash
pnpm --filter @ao-web/game-server dev
pnpm --filter @ao-web/web dev
```

(En ese caso conviene haber corrido antes `pnpm run build:shared` o el `dev` del shared en paralelo.)

### Build y arranque del server (producción local o PaaS)

Desde la raíz `ao-web/`:

```bash
pnpm install
pnpm run build
pnpm start
```

`pnpm start` ejecuta `node dist/index.js` del paquete `@ao-web/game-server` (requiere `pnpm run build` antes, que compila `shared` + server).

## Variables de entorno

### `apps/game-server`

| Variable | Rol |
|----------|-----|
| **`JWT_SECRET`** | Secreto HMAC para JWT. **Producción:** obligatorio, mínimo 32 caracteres; si falta o es corto, el proceso termina. **Desarrollo:** default `change-me-dev-secret`. |
| **`SQLITE_PATH`** | Ruta del archivo SQLite (default `./data/ao-alpha.sqlite`). En Railway u otro PaaS, usá un **volumen persistente** y apuntá esta variable a un path dentro del volumen. |
| **`PORT`** | Puerto HTTP (default **3333**). Railway y similares inyectan `PORT`; el mismo proceso atiende el upgrade WebSocket en `/v0/ws`. |
| **`CORS_ORIGINS`** | Orígenes permitidos para el navegador, **separados por coma** (ej. `https://mi-app.vercel.app`). **Producción:** obligatorio. **Desarrollo:** si no se define, se permiten `localhost:5173` y `127.0.0.1:5173` (y cualquier extra que agregues aquí). |
| **`TRUST_PROXY`** | `1` o `true` para `trust proxy` en Express (recomendado detrás de Railway/nginx). Mejora `req.ip` para rate limiting. |
| **`SEED_ADMIN_USERNAME`** | Usuario de la cuenta **admin** asegurada al iniciar el server (default `admin`). |
| **`SEED_ADMIN_PASSWORD`** | Contraseña de esa cuenta admin (default `admin123`). Cambiala en producción; el server avisa en log si seguís con el default en prod. |
| **`LOG_LEVEL`** | Nivel de logs de `pino` (default `info`). |

### `apps/web`

| Variable | Rol |
|----------|-----|
| **`VITE_API_URL`** | URL base del API **https** en producción (sin barra final), ej. `https://tu-api.up.railway.app`. En desarrollo, si no está definida, default `http://localhost:3333`. |
| **`VITE_WS_URL`** | URL completa del WebSocket (incluye path `/v0/ws`), ej. `wss://tu-api.up.railway.app/v0/ws`. Si no se define, se **deriva** de `VITE_API_URL` (`http`→`ws`, `https`→`wss`). |
| **`VITE_API_BASE`** | *Deprecado:* mismo uso que `VITE_API_URL`; preferí `VITE_API_URL`. |

Los secretos del server **no** van en variables `VITE_*`: Vite solo embebe `VITE_` en el bundle del cliente.

**Ejemplo (PowerShell, sesión actual):**

```powershell
$env:JWT_SECRET = "tu-secreto-largo"
$env:SQLITE_PATH = "./data/mi-alpha.sqlite"
pnpm dev
```

**Ejemplo (bash):**

```bash
export JWT_SECRET="tu-secreto-largo"
export SQLITE_PATH="./data/mi-alpha.sqlite"
pnpm dev
```

## Flujo de uso

1. **Registrar** cuenta (`POST /api/v1/auth/register`) — también devuelve token y datos de cuenta; el frontend suele guardar el JWT.
2. **Login** (`POST /api/v1/auth/login`) — JWT con claims `sub` (account id), `role`, `scope: "game:connect"`.
3. **Crear personaje** — `POST /api/v1/characters` con `Authorization: Bearer <token>`, body `{ "name", "classId" }`. Nombre 3–18 caracteres `[a-zA-Z0-9_]`, máximo 8 personajes por cuenta.
4. **Listar y elegir personaje** — `GET /api/v1/characters` y selección en UI.
5. **Entrar al juego** — conectar WebSocket a `/v0/ws`, enviar `session.connect` con el token, luego `game.enter` con el `characterId` elegido; el server valida que el personaje pertenezca a la cuenta.

Catálogo de clases para el cliente: `GET /api/v1/classes/catalog`.

## Admin

- Al arrancar, el server llama a **`ensureAdminAccount`** con `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD`: existe siempre una cuenta con rol **`admin`** (útil en dev).
- Las cuentas normales registradas por API tienen rol **`player`**.
- Los paneles admin en el cliente son solo UX: **cada acción sensible se valida en el servidor** comprobando `accounts.role === "admin"` en la sesión WebSocket.
- Capacidades actuales vía WS: balance runtime, edición de clases y de hechizos, y stream de debug hacia admins. Detalle en [`docs/08-admin-system.md`](docs/08-admin-system.md).

## Documentación

- **Narrativa y referencia técnica**: [`docs/`](docs/) (overview, auth, WebSocket, API, modelo de datos, seguridad, admin, setup, roadmap).
- **Diagramas**: [`docs/diagrams/README.md`](docs/diagrams/README.md) — índice a contexto, contenedores, flujos auth/gameplay, modelo de datos y admin.

## Deploy (resumen): Railway + Vercel

1. **Railway (backend)**  
   - Conectá el repo; **root directory** del servicio: `ao-web` (raíz del monorepo en el repo).  
   - **Build command:** `pnpm install && pnpm run build`  
   - **Start command:** `pnpm start`  
   - Variables: `JWT_SECRET` (≥32 chars), `CORS_ORIGINS=https://TU-DOMINIO-VERCEL.app`, `TRUST_PROXY=1`, `SQLITE_PATH` en un path persistente (creá **Volume** y montalo, ej. `/data` → `SQLITE_PATH=/data/ao.sqlite`), `SEED_ADMIN_PASSWORD` fuerte. `PORT` lo define Railway.  
   - Copiá la URL pública **https** del servicio (API + WebSocket en el mismo host).

2. **Vercel (frontend)**  
   - Si el repo tiene la carpeta `ao-web` en la raíz: en Vercel poné **Root Directory** = `ao-web`, **Install** `pnpm install`, **Build** `pnpm --filter @ao-web/web build`, **Output** `apps/web/dist` (framework Vite u “Other”).  
   - En **Environment Variables** (para el build): `VITE_API_URL` y opcionalmente `VITE_WS_URL` (`wss://…/v0/ws`).  
   - El dominio de producción (y previews, si los usás) tiene que estar listado en `CORS_ORIGINS` del backend.

Pasos detallados: ver la sección de entrega en el hilo / documentación interna; el servidor ya no fija orígenes CORS a localhost en producción.

## Roadmap (orientativo)

- **Refresh tokens** y revocación real de sesión (`POST /api/v1/auth/logout` hoy no invalida JWT).
- **Persistencia más profunda** del personaje (p. ej. posición/mapa, inventario, progresión).
- **Inventario y economía** acoplados al protocolo autoritativo.
- **Rate limiting distribuido** (hoy es en memoria por proceso).
- **Migraciones SQLite versionadas** y más tests de integración (auth + WS + permisos admin).

---

*Stack del monorepo: **pnpm** workspaces, **TypeScript** estricto, paquete compartido **`@ao-web/shared`** (schemas Zod / protocolo).*
