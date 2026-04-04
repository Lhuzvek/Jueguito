# 08 - Admin System

## Principio de autorización

El sistema admin está protegido por rol de cuenta persistido en DB:

- `accounts.role = "admin"` habilita acciones.
- validación ocurre en servidor WS (`state.accountRole === "admin"`).

El cliente puede mostrar paneles, pero sin rol admin el server rechaza.

## Canales admin existentes

Mensajes WS:

- `admin.balance.request`
- `admin.classes.request`
- `admin.spells.request`
- `admin.debug.log` (server -> admins)

## Capacidades actuales

## Balance runtime (`admin.balance.request`)

- `get`: snapshot actual.
- `patch`: aplica overrides validados por schema.
- `reset`: vuelve a defaults en memoria.

Efecto:

- reprograma ticks y sincroniza vitals online según callbacks.

## Clases runtime (`admin.classes.request`)

- `list`, `create`, `update`, `delete`, `assignPlayer`, `resetDefaults`.
- Actualizaciones impactan en jugadores online:
  - reclamp vitals
  - saneo de barras (`allowedSpellIds`)
  - sync de clase/loadout al cliente

## Spells runtime (`admin.spells.request`)

- `list`, `create`, `update`, `delete`, `resetDefaults`.
- Al modificar spells:
  - sync de catálogo a clientes in-game
  - saneo de clases y loadouts afectados (`reconcileWorldAfterSpellRegistryChange`)

## Debug stream (`admin.debug.log`)

- Solo se envía a sockets admin autenticados.
- Eventos útiles: combate, recursos, errores admin, cambios runtime.
- No persiste históricamente (memoria cliente).

## Límites actuales

- Runtime admin vive en memoria; al reiniciar, vuelve a defaults de código.
- No hay auditoría persistente de acciones admin.
- No hay permisos granulares (solo admin global vs player).
