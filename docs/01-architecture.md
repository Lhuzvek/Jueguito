# 01 - Architecture

## Separación HTTP vs WebSocket

El proyecto separa intencionalmente responsabilidades:

- **HTTP (Express)** para operaciones transaccionales:
  - register/login/logout
  - listado y creación de personajes
  - catálogo de clases para UI de creación
- **WebSocket (`/v0/ws`)** para sesión viva de juego:
  - autenticación de sesión (`session.connect`)
  - entrada al mundo (`game.enter`)
  - movimiento, combate, chat, estado y mensajes admin runtime

Esta separación evita mezclar gameplay de alta frecuencia con endpoints REST.

## Flujo general del sistema

1. Frontend autentica por HTTP (token JWT).
2. Frontend consulta personajes de la cuenta y permite crear/seleccionar.
3. Frontend abre WS y envía `session.connect` con JWT.
4. Server valida token + cuenta real en SQLite.
5. Cliente envía `game.enter` con `characterId`.
6. Server valida ownership y spawnea entidad en mapa.
7. Gameplay continúa por WS con validaciones autoritativas.

## Server authoritative (en práctica)

La autoridad está en server, no en UI. En `ws/handler.ts`:

- Rechaza mensajes fuera de fase (`await_connect`, `authenticated`, `in_game`).
- Rechaza `game.enter` si el personaje no pertenece a la cuenta del token.
- Valida secuencia y reglas de movimiento.
- Valida cooldown, maná, rango y target en casts.
- Valida permisos admin por `accountRole`.

El cliente envía intención; el server decide estado final y sincroniza.

## Componentes clave

- `apps/game-server/src/index.ts`
  - bootstrap HTTP + WS + ticks de sistema
  - inicializa SQLite y seed admin
- `apps/game-server/src/http/routes.ts`
  - auth y personajes
- `apps/game-server/src/ws/handler.ts`
  - core del protocolo y gameplay
- `apps/game-server/src/world/*`
  - estado de entidades, daño, status, zonas persistentes
- `apps/web/src/net/connection.ts`
  - capa de transporte cliente (HTTP + WS)
- `apps/web/src/App.tsx`
  - orquesta login, selección de personaje y entrada al juego

## Decisiones de diseño relevantes

- **DB simple (SQLite)** para alpha: baja fricción y datos persistentes reales.
- **Auth por token corto (1h)** sin refresh token todavía: suficiente para fase actual.
- **Runtime registries en memoria** (balance/clases/spells) para admin tooling rápido.
- **Contrato compartido** (`@ao-web/shared`) para minimizar drift de protocolo.
