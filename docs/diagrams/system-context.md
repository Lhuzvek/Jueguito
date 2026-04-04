# System Context

Vista de alto nivel del sistema real: quién interactúa con quién y por qué canal.

```mermaid
flowchart LR
  Player[Jugador]
  Web[Frontend Web\nReact + Vite + PixiJS]
  API[Game Server HTTP\nExpress routes]
  WS[Game Server WS\n/v0/ws + handler]
  DB[(SQLite\naccounts + characters)]

  Player -->|UI| Web
  Web -->|HTTP REST\nregister/login/characters| API
  Web -->|WebSocket\nsession.connect + gameplay| WS
  API -->|auth + characters| DB
  WS -->|valida cuenta/token\nownership de character| DB
```

## Estructura para draw.io (rápida)

- **Nodos**
  - Jugador
  - Frontend Web (React)
  - Game Server HTTP (Express)
  - Game Server WS (`/v0/ws`)
  - SQLite
- **Aristas**
  - Jugador -> Frontend Web (UI)
  - Frontend Web -> HTTP (auth/characters)
  - Frontend Web -> WS (real-time gameplay)
  - HTTP -> SQLite
  - WS -> SQLite (validación de sesión/personaje)

## Notas / límites del diagrama

- No muestra módulos internos (runtime balance/classes/spells), solo contexto.
- SQLite aparece como una sola unidad aunque tenga dos tablas principales.
