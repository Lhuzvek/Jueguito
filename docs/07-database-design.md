# 07. Database Design

## Estado
Supabase PostgreSQL fue elegido para Fase 3, pero no hay proyecto configurado, schema, migraciones ni datos persistidos.

## Fuente de verdad
- PostgreSQL y sus snapshots versionados serán la fuente de verdad.
- Supabase Realtime solo transportará eventos/notificaciones después de persistir.
- El cliente nunca escribirá resultados, HP, efectos o snapshots directamente.
- Los Route Handlers server-authoritative validarán intenciones y ejecutarán el motor.

## Tablas candidatas para diseñar
- `guest_profiles`: vínculo con `auth.users`, nickname, estado y timestamps.
- `rooms`: código/invitación, host, estado, capacidad y expiración.
- `room_members`: pertenencia, rol, readiness y conexión.
- `matches`: estado, ronda, ganador, `state_version` y timestamps.
- `match_players`: asiento, HP, conteos y pertenencia al match.
- `card_instances`: definición de carta, propietario, zona y posición.
- `round_selections`: selección privada por jugador, ronda e idempotencia.
- `round_results`: información pública de rondas resueltas.
- `match_events`: event log append-only autorizado.
- `match_snapshots`: snapshot interno versionado para recuperación.
- `idempotency_records`: resultado estable de mutaciones reintentadas.

Esta lista no constituye una migración final. Nombres, columnas, retención y normalización deben aprobarse antes de crear schema.

## Constraints e índices obligatorios a diseñar
- Unicidad de `room_members(room_id, guest_profile_id)`.
- Unicidad de asiento por match y máximo de dos jugadores.
- Unicidad de `round_selections(match_id, round_number, player_id)`.
- Unicidad de `idempotency_records(actor_id, idempotency_key)`.
- Unicidad de `match_snapshots(match_id, state_version)`.
- Compare-and-swap sobre `matches.state_version` para evitar doble resolución.
- Índices por membresía, estado/expiración, match/ronda y versión.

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

No usar Postgres Changes sobre tablas privadas completas.
