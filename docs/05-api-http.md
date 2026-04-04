# 05 - API HTTP

Base local por defecto: `http://localhost:3333`

## `GET /health`

### Response 200

```json
{ "status": "ok", "service": "game-server" }
```

## `GET /api/v1/classes/catalog`

Devuelve clases runtime (las mismas que se usan en creación de personaje y UI).

### Response 200

```json
{
  "classes": [
    { "id": "warrior", "name": "Guerrero" },
    { "id": "mage", "name": "Mago" }
  ]
}
```

## `POST /api/v1/auth/register`

### Request

```json
{
  "username": "nuevo_user",
  "password": "password-seguro"
}
```

### Response 201

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "account": {
    "id": "uuid-account",
    "username": "nuevo_user",
    "role": "player"
  }
}
```

### Errores comunes

- `400 INVALID_USERNAME`
- `400 INVALID_PASSWORD`
- `409 USERNAME_TAKEN`
- `429 RATE_LIMIT`

## `POST /api/v1/auth/login`

### Request

```json
{
  "username": "nuevo_user",
  "password": "password-seguro"
}
```

### Response 200

Igual forma que register.

### Errores comunes

- `401 INVALID_CREDENTIALS`
- `429 RATE_LIMIT`

## `POST /api/v1/auth/logout`

### Response 204

No body. Actualmente no revoca token.

## `GET /api/v1/characters`

Requiere `Authorization: Bearer <jwt>`.

### Response 200

```json
{
  "characters": [
    {
      "id": "uuid-char",
      "name": "MiMago",
      "classId": "mage",
      "createdAt": "2026-03-31T00:00:00.000Z"
    }
  ]
}
```

### Errores comunes

- `401 AUTH_REQUIRED`
- `401 TOKEN_INVALID`
- `401 INVALID_ACCOUNT`

## `POST /api/v1/characters`

Requiere `Authorization: Bearer <jwt>`.

### Request

```json
{
  "name": "MiMago",
  "classId": "mage"
}
```

### Response 201

```json
{
  "character": {
    "id": "uuid-char",
    "name": "MiMago",
    "classId": "mage",
    "createdAt": "2026-03-31T00:00:00.000Z"
  }
}
```

### Errores comunes

- `400 INVALID_NAME`
- `400 INVALID_CLASS`
- `400 CHAR_LIMIT`
- `409 NAME_TAKEN`
- `401 TOKEN_INVALID` / `INVALID_ACCOUNT`
