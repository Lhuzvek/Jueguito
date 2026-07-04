# 07. Database Design

## Estado del MVP
No se usa base de datos en la implementación inicial.

## Qué se debe guardar en el MVP local
- Nicknames de sesión
- Estado de partida en memoria
- Historial de rondas para la pantalla actual

## Diseño futuro recomendado
- guest_sessions: id, session_id, nickname, last_seen_at, status
- players: id, display_name, current_match_id, status
- matches: id, mode, status, created_at, started_at, finished_at
- rounds: id, match_id, round_number, result, damage_applied
- cards: id, name, element, type, power, effect, rarity
- rooms: id, code, host_player_id, status, max_players
- tournaments: id, code, host_player_id, status, player_limit

## Recomendación técnica
Para el MVP, conservar el estado en memoria. Para fases posteriores, usar Postgres con una solución gestionada para simplificar despliegue y mantenimiento.
