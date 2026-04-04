# 03 - Character System

## Modelo account -> characters

Relación real en DB:

- una `account` puede tener varios `characters`
- cada `character` pertenece a una sola `account` (`account_id`)

En runtime WS, `GameConnectionState` guarda:

- `accountId` / `accountRole`
- `characterId` seleccionado
- `entityId` activo en mundo

## Creación de personaje

Endpoint: `POST /api/v1/characters`

Validaciones:

- token Bearer válido
- clase existente en runtime (`hasRuntimeClass`)
- nombre válido (`^[a-zA-Z0-9_]{3,18}$`)
- límite por cuenta (`MAX_CHARACTERS_PER_ACCOUNT = 8`)
- nombre único por DB (índice UNIQUE)

Inicialización:

- `maxHp`/`maxMana` por `scaledMaxHp`/`scaledMaxMana`
- `hp`/`mana` al máximo inicial
- `equippedSpellSlots` default según `allowedSpellIds` de la clase

## Selección de personaje

Frontend (`CharacterSelectScreen.tsx`):

- lista personajes del endpoint
- botón `Entrar` por personaje
- formulario de creación simple (nombre + clase)

`App.tsx` bloquea entrada al gameplay hasta tener un `characterId` seleccionado.

## Entrada al mundo y ownership

En `game.enter` (`ws/handler.ts`):

- server obtiene personaje por `characterId`
- rechaza si no existe o si `accountId` no coincide con el de la sesión WS
- clampa HP/Mana persistidos contra valores máximos actuales de clase/balance
- sanea loadout persistido según spells permitidos de clase

## Persistencia durante ciclo de juego

En `ws.on("close")`:

- si hay sesión `in_game`, guarda en SQLite:
  - `classId`
  - `hp`, `maxHp`
  - `mana`, `maxMana`
  - `equippedSpellSlots`

## Qué no persiste todavía (a confirmar / pendiente)

- `mapId` y `position` final del personaje.
- inventario/equipo/progresión profunda.
- histórico de sesiones por personaje.
