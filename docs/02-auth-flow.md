# 02 - Auth Flow

## Flujo real implementado

1. **Register** (`POST /api/v1/auth/register`) o **Login** (`POST /api/v1/auth/login`).
2. Server devuelve `accessToken` JWT y datos de cuenta (`id`, `username`, `role`).
3. Frontend consulta personajes con `GET /api/v1/characters` (Bearer token).
4. Usuario crea personaje (`POST /api/v1/characters`) o elige uno existente.
5. Frontend abre WS y manda `session.connect` con el JWT.
6. Server valida JWT + cuenta en DB y responde `session.connected`.
7. Frontend manda `game.enter` con `characterId`.
8. Server valida ownership del personaje y recién ahí entra al mundo.

## Register/Login: reglas actuales

- Username normalizado a minúsculas en server.
- Validación de username: regex `^[a-zA-Z0-9_]{3,24}$`.
- Password: longitud `8..128`.
- Rate-limit simple in-memory por IP y scope (`login`/`register`).
- Password hash con `bcrypt` (`hashSync(..., 12)`).

## JWT y claims

`auth/tokens.ts` usa:

- `issuer: "ao-web-dev"`
- `audience: "ao-web-game"`
- `expiresIn: "1h"`
- claims requeridos:
  - `sub` (accountId)
  - `role` (`player` | `admin`)
  - `scope` (`game:connect`)

## Validación al abrir WS

En `ws/handler.ts`:

- Se exige que el primer mensaje sea `session.connect` en <= 5s.
- Si JWT inválido/expirado, envía `error.auth` y cierra socket.
- Aunque JWT sea válido, también busca la cuenta por `sub` en SQLite.
  - Si no existe, rechaza.

Esto evita confiar ciegamente en un token de cuenta eliminada/inconsistente.

## Logout actual

- Endpoint `POST /api/v1/auth/logout` devuelve `204`.
- No hay invalidación de token server-side todavía (pendiente).
