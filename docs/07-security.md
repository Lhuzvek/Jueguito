# 07 - Security

## Controles implementados hoy

## Passwords

- Nunca se guardan en texto plano.
- Hash con `bcrypt` (`bcryptjs`) y costo 12.
- Verificación por `compareSync`.

## JWT

- Firma HMAC con `JWT_SECRET`. En producción el server no arranca sin secreto válido (mínimo 32 caracteres).
- Claims obligatorios: `sub`, `role`, `scope`.
- Validación de `issuer`, `audience`, expiración.
- TTL actual: 1 hora.

## Validación de cuenta real

Aunque el JWT valide criptográficamente, el server también busca `sub` en SQLite en `session.connect`.
Si la cuenta no existe, rechaza conexión.

## Ownership de personaje

`game.enter` exige que `characterId` pertenezca al `accountId` autenticado.
No se puede entrar con personaje de otra cuenta enviando un ID arbitrario.

## Roles y permisos

- Rol vive en DB (`accounts.role`).
- Admin checks server-side (`state.accountRole === "admin"`).
- Cliente puede ocultar/mostrar UI, pero eso no otorga permisos.

## Rate limiting

- Login/register tienen rate limit in-memory por IP.
- Ventana y límites actuales:
  - 60 segundos
  - 20 intentos por scope (`login`/`register`)

## Server authoritative

El servidor valida acciones de gameplay:

- movimiento (secuencia, colisiones)
- casts (hechizo permitido por clase + mana/cd/rango/target)
- loadout de barra (solo spells permitidos y existentes)

## Riesgos y límites actuales

- Rate limit in-memory: no escala multi-instancia.
- Logout no revoca tokens.
- Sin refresh token / rotación.
- SQLite local: suficiente alpha, no HA.
- Secretos con defaults de desarrollo si no se setean env vars.

## Recomendaciones inmediatas

- Forzar `JWT_SECRET` no-default en deploy.
- Agregar refresh token + revocación.
- Mover rate-limit a almacenamiento compartido (Redis) si hay más de una instancia.
- Endurecer CORS/headers para entorno público.
