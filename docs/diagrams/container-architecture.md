# Container Architecture

Separación en contenedores/límites de ejecución según el código actual del repositorio.

```mermaid
flowchart TB
  subgraph FE[apps/web]
    App[App.tsx\norquestación auth/character/game]
    Net[net/connection.ts\nHTTP + WS transport]
    UI[LoginScreen + CharacterSelectScreen + GameShell]
    Stores[Stores cliente\nchat/entity/mana/spellLoadout/...]
  end

  subgraph BE[apps/game-server]
    Index[index.ts bootstrap]
    Http[http/routes.ts\nREST auth/characters]
    Ws[ws/handler.ts\nprotocolo + gameplay]
    AuthDB[persistence/authDb.ts\nSQLite access]
    Runtime[runtimeBalance + runtimeClasses + runtimeSpells]
    World[world/*\nmovement/combat/status/ground]
  end

  DB[(SQLite file)]

  App --> UI
  App --> Net
  UI --> Stores
  Net -->|HTTP| Http
  Net -->|WS| Ws

  Index --> Http
  Index --> Ws
  Http --> AuthDB
  Ws --> AuthDB
  Ws --> Runtime
  Ws --> World
  Runtime --> World
  AuthDB --> DB
```

## Estructura para draw.io (rápida)

- **Frontend**
  - `App.tsx`
  - `net/connection.ts`
  - UI auth/selección/game
  - stores cliente
- **Backend**
  - `index.ts`
  - `http/routes.ts`
  - `ws/handler.ts`
  - `persistence/authDb.ts`
  - `runtime*`
  - `world/*`
- **Persistencia**
  - SQLite

## Notas / límites del diagrama

- Se agrupan muchos stores y módulos `world/*` para mantener legibilidad.
- No desglosa cada mensaje del protocolo WS.
