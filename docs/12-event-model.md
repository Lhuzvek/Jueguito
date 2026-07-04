# 12. Event Model

## Estado
El sprint persiste y emite `match_started`, `round_resolved` y `match_finished`. El resto continúa como taxonomía futura.

## Envelope común

```ts
type EventEnvelope<T> = {
  eventId: string;
  type: string;
  occurredAt: string;
  stateVersion: number;
  roomId?: string;
  matchId?: string;
  roundNumber?: number;
  payload: T;
};
```

Los eventos privados agregan destinatario server-side; no se confía en un `playerId` propuesto por el cliente.

## Eventos de lobby: `room:{roomId}`

| Evento | Visibilidad | Payload mínimo |
|---|---|---|
| `room_created` | Miembros autorizados | roomId, creator público, capacity |
| `player_joined` | Miembros autorizados | player público, memberCount |
| `player_ready` | Miembros autorizados | playerId, ready |
| `match_started` | Miembros autorizados | matchId, participantes públicos |

## Eventos públicos: `match:{matchId}`

| Evento | Payload mínimo permitido |
|---|---|
| `both_players_selected` | roundNumber, readiness de ambos sin cartas |
| `round_revealed` | roundNumber, cartas jugadas ya públicas |
| `round_resolved` | valores de combate, efectos, daño, HP, conteos, resultado |
| `match_finished` | ganador, ronda final, versión |
| `rematch_requested` | jugador solicitante, estado público de aceptación |
| `player_disconnected` | playerId, timestamp, estado público |
| `player_reconnected` | playerId, timestamp, estado público |

## Eventos privados: `player:{playerId}`

| Evento | Payload mínimo permitido |
|---|---|
| `private_hand_dealt` | mano propia, acciones disponibles, versión |
| `card_selected_ack` | roundNumber, selección propia confirmada, idempotencyKey |
| `private_view_updated` | mano propia, selección propia, acciones, versión |
| `private_action_rejected` | código de error propio y metadata segura |
| `private_reconnection_restored` | snapshot privado propio y versión |

## Reglas de publicación
- `card_selected_ack` nunca se publica en `match:{matchId}`.
- `both_players_selected` no contiene IDs, nombres ni metadatos de cartas.
- `round_revealed` solo existe después de que ambas selecciones fueron validadas.
- `round_resolved` deriva exclusivamente del motor ejecutado por el servidor.
- Todo evento con estado incluye `stateVersion`; consumidores aplican orden e idempotencia.
- El historial público se construye solo con eventos revelados/resueltos.
- Los eventos se persisten antes de emitir Broadcast.
- Presence comunica conectividad efímera y no reemplaza `stateVersion` ni snapshots.
- No se suscriben clientes a Postgres Changes de tablas privadas completas.
- El trigger de quickplay envía a cada `player:{playerId}` únicamente `matchId` y `stateVersion`; el payload completo se obtiene por API.

## Orden feliz esperado
`room_created` → `player_joined` → `player_ready` → `match_started` → `private_hand_dealt` → `card_selected_ack` → `both_players_selected` → `round_revealed` → `round_resolved` → `match_finished`.

Los eventos de desconexión, reconexión y revancha pueden intercalarse según estado, pero no saltan validaciones ni revelan información privada.

## Extensibilidad reservada
- Los comandos futuros usarán una unión discriminada y envelopes versionados para agregar intenciones sin acoplar UI, transporte y persistencia.
- PASS no es hoy un comando ni un evento: solo se reserva la capacidad estructural de incorporarlo después de definir semántica y timeout.
- Timer/deadline futuros serán datos autoritativos emitidos por servidor; ningún evento de cliente podrá declarar que el tiempo expiró.
