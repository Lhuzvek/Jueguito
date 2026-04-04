# Auth Flow Diagram

Flujo real de autenticación y entrada al mundo, combinando HTTP (cuenta/personajes) y WS (sesión gameplay).

```mermaid
sequenceDiagram
  participant U as Usuario
  participant FE as Frontend (apps/web)
  participant API as HTTP routes (game-server)
  participant DB as SQLite
  participant WS as WS handler (game-server)

  alt Registro
    U->>FE: Completa username/password
    FE->>API: POST /api/v1/auth/register
    API->>DB: INSERT account (bcrypt hash)
    API-->>FE: accessToken + account
  else Login
    U->>FE: Ingresa credenciales
    FE->>API: POST /api/v1/auth/login
    API->>DB: SELECT account + verify bcrypt
    API-->>FE: accessToken + account
  end

  FE->>API: GET /api/v1/characters (Bearer JWT)
  API->>DB: SELECT characters by account_id
  API-->>FE: lista de personajes

  opt Crear personaje
    FE->>API: POST /api/v1/characters
    API->>DB: INSERT character
    API-->>FE: character creado
  end

  U->>FE: Selecciona characterId
  FE->>WS: session.connect (JWT)
  WS->>DB: valida cuenta sub del token
  WS-->>FE: session.connected
  FE->>WS: game.enter(characterId)
  WS->>DB: valida ownership del characterId
  WS-->>FE: game.spawn (entra al mundo)
```

## Estructura para draw.io (rápida)

- **Estados**
  - Unauthenticated
  - Authenticated (token)
  - Character selected
  - WS authenticated
  - In game
- **Transiciones**
  - register/login -> token
  - token -> list/create characters
  - select character -> `session.connect`
  - `session.connected` -> `game.enter`
  - ownership OK -> `game.spawn`

## Notas / límites del diagrama

- No se muestran errores (401/409/429) para no recargar.
- El flujo de logout actual es simple (`204`) y no revoca token.
