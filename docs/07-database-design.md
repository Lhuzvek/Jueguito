# 07. Database Design

## Estado
La migración `202607040001_quickplay.sql` define el schema mínimo y fue aplicada con `supabase db reset` en el entorno local. Tablas, RLS, funciones y política Realtime fueron verificadas directamente en PostgreSQL.

## Fuente de verdad
- PostgreSQL y sus snapshots versionados serán la fuente de verdad.
- Supabase Realtime solo transportará eventos/notificaciones después de persistir.
- El cliente nunca escribirá resultados, HP, efectos o snapshots directamente.
- Los Route Handlers server-authoritative validarán intenciones y ejecutarán el motor.

## Tablas del sprint
- `quickplay_queue`: jugador guest, nickname y orden FIFO.
- `matches`: snapshot JSONB privado, estado, ronda, `state_version` y lease de resolución.
- `match_players`: exactamente dos membresías/asientos por partida creada.
- `match_selections`: carta privada por jugador/ronda e `idempotency_key` único.
- `match_events`: evento persistido, versión, payload público mínimo y destinatarios privados.

## Concurrencia implementada
- `join_quickplay` usa advisory transaction lock y `FOR UPDATE SKIP LOCKED` para reclamar el primer rival.
- Unicidad de asiento, selección por jugador/ronda e idempotency key.
- `claim_round_resolution` concede un lease único con recuperación tras 30 segundos.
- `complete_round_resolution` exige versión/ronda esperadas y persiste snapshot + evento antes del Broadcast.

## RLS y acceso
- Anonymous users de Supabase Auth usan identidad autenticada temporal.
- Cada jugador solo puede leer su perfil, membresías y proyección privada autorizada.
- El estado interno, selecciones rivales, snapshots completos y service role nunca se exponen al cliente.
- Las políticas RLS deben tener tests negativos antes de cualquier preview público.
- `SUPABASE_SERVICE_ROLE_KEY` se reserva al servidor y tareas administrativas mínimas.

## Ciclo futuro de persistencia
1. Route Handler autentica y valida la intención.
2. PostgreSQL registra selección/idempotencia.
3. La segunda selección reclama resolución mediante versión/constraint.
4. El servidor ejecuta el motor puro.
5. PostgreSQL persiste resultado, evento y snapshot versionado.
6. Solo después se publica Broadcast privado explícito y filtrado.

No usar Postgres Changes sobre tablas privadas completas. Todas las tablas canónicas tienen RLS habilitado y ninguna política de lectura cliente.
