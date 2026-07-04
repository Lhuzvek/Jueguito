# 09. Realtime Architecture

## Estado
Supabase Realtime fue elegido, pero no está configurado. No existen canales, backend, persistencia ni salas implementadas.

## Proveedor aprobado
- Broadcast privado para eventos explícitos y filtrados.
- Presence para conexión/readiness efímeros, nunca como fuente de verdad.
- RLS de Realtime para autorizar room, match y player.
- PostgreSQL/snapshots para rehidratación ante duda o gap.
- No usar Postgres Changes sobre tablas privadas completas.

## Topología futura de canales

```text
room:{roomId} -> lobby privado y presencia previa al match
match:{matchId} -> eventos públicos para participantes autorizados
player:{playerId} -> información privada del jugador autorizado
```

- `room:{roomId}` solo acepta miembros de la sala y publica cambios de lobby, nunca manos.
- `match:{matchId}` publica estado compartido: HP, conteos, readiness sin identidad de carta, revelaciones y resultados.
- `player:{playerId}` publica mano propia, selección confirmada, acciones disponibles, errores privados y reconexión propia.
- Suscribirse a cualquier canal exige autorización server-side; conocer un ID no concede acceso.
- Si el proveedor no soporta canales privados suficientes, el servidor debe producir payloads individualizados por conexión.

## Flujo futuro de sala privada
1. El creador solicita una sala y recibe `roomId` más credencial de participación temporal.
2. El segundo jugador solicita unirse; el servidor valida capacidad, estado e identidad invitada.
3. Cada jugador confirma `player_ready` en el lobby.
4. El servidor crea el match autoritativo y vincula exactamente dos participantes.
5. Se publica `match_started` en el canal de sala con el `matchId`, sin estado privado.
6. Cada jugador recibe `private_hand_dealt` únicamente en su canal privado.
7. Los clientes dejan el lobby operativo y consumen snapshot público más snapshot privado propio.

## Flujo futuro de selección simultánea
1. El cliente envía intención de seleccionar `cardInstanceId`, `matchId`, `roundNumber` e `idempotencyKey`.
2. El servidor autentica al jugador, valida pertenencia, ronda, fase y propiedad de la carta.
3. El servidor guarda la selección de forma privada y responde `card_selected_ack` solo al jugador.
4. El canal público puede recibir `both_players_selected` cuando ambas selecciones existen, sin IDs de cartas.
5. El servidor ejecuta el motor una sola vez y persiste evento/snapshot.
6. Se publica `round_revealed` con ambas cartas ya públicas.
7. Se publica `round_resolved` con cálculo, daño, HP, conteos y versión de estado.
8. Cada canal privado recibe su nueva mano y acciones disponibles.

## Catálogo mínimo de eventos
- `room_created`
- `player_joined`
- `player_ready`
- `match_started`
- `private_hand_dealt`
- `card_selected_ack`
- `both_players_selected`
- `round_revealed`
- `round_resolved`
- `match_finished`
- `rematch_requested`
- `player_disconnected`
- `player_reconnected`

La visibilidad y payload de cada evento se especifican en `docs/12-event-model.md`.

## Snapshots y reconexión
- Cada cambio autoritativo incrementa `stateVersion` de forma monotónica.
- El snapshot público y el privado deben compartir `matchId`, `roundNumber` y `stateVersion`.
- El cliente descarta eventos con versión anterior o igual a la ya aplicada.
- Ante un salto de versión o reconexión, solicita un snapshot público y su snapshot privado propio.
- Nunca se reconstruye la vista enviando el estado interno completo del match.
- La selección privada confirmada puede restaurarse solo al jugador propietario.

## Regla de consistencia
Persistir primero, emitir después. Si Broadcast falla, el cliente recupera el estado desde snapshots en PostgreSQL; nunca se reconstruye la verdad solo desde Presence o mensajes efímeros.
