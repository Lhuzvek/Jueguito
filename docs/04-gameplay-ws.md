# 04 - Gameplay WS

## Canal y contrato

- URL: `ws://<host>:<port>/v0/ws` en local, o `wss://…/v0/ws` en producción (configurado con `VITE_WS_URL` o derivado de `VITE_API_URL`).
- Protocolo validado con schemas compartidos (`safeParseClientToServerMessage`).
- Mensajes fuera de contrato -> `error.protocol`.

## Fases de conexión

- `await_connect`: solo acepta `session.connect`.
- `authenticated`: sesión válida pero fuera del mundo.
- `in_game`: gameplay habilitado.

Mensajes fuera de fase se rechazan con `error.generic` o cierre de socket.

## Mensajes cliente -> server más usados

- `session.connect` (JWT)
- `game.enter` (`characterId`)
- `move.intent` (con `sequence`)
- `chat.send`
- `melee.intent`
- `ranged.intent`
- `spell.cast`
- `spell.loadout.request`
- `potion.channel`
- `admin.*.request` (si role admin)

## Mensajes server -> cliente más usados

- `session.connected`
- `game.spawn`
- `state.position`
- `chat.message`
- `combat.hit`
- `state.hp`, `state.mana`, `state.class`
- `spell.effect`
- `spell.loadout.sync`
- `spell.catalog.sync`
- `error.protocol`, `error.auth`, `error.generic`

## Ejemplos de payload (simplificados)

### `session.connect`

```json
{
  "schemaVersion": 0,
  "type": "session.connect",
  "correlationId": "uuid",
  "payload": {
    "accessToken": "<jwt>",
    "clientBuild": "web-dev"
  }
}
```

### `game.enter`

```json
{
  "schemaVersion": 0,
  "type": "game.enter",
  "correlationId": "uuid",
  "payload": {
    "characterId": "uuid-character"
  }
}
```

### `spell.cast`

```json
{
  "schemaVersion": 0,
  "type": "spell.cast",
  "correlationId": "uuid",
  "payload": {
    "spellId": "rayo_helado",
    "targetEntityId": "uuid-target"
  }
}
```

## Validaciones autoritativas importantes

- **Movimiento**: secuencia creciente, colisiones, tiles bloqueados, estados que bloquean movimiento.
- **Chat**: longitud y estado `in_game`.
- **Combate**:
  - melee/ranged con cooldown/rango
  - spell cast permitido por clase + `tryCastSpell` (mana, cd, target, range)
- **Loadout**:
  - `spell.loadout.request` validado contra spells permitidos de clase y spells existentes runtime.

## Sincronización de estado

- `state.position` al caster + broadcast a otros.
- `state.mana` solo al jugador dueño.
- `state.hp` broadcast en mapa.
- ticks globales para regen/canales/status/zonas.

## Nota operativa

El server usa estado in-memory para entidades conectadas (mapas/ocupación), y persiste un subconjunto al desconectar.
