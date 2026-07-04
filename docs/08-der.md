# 08. DER

## Estado
DER del schema mínimo versionado para quickplay. La migración fue aplicada y probada localmente; todavía no existe despliegue remoto.

## Relaciones implementadas en migración

```text
auth.users (Supabase Auth)
  1 ── 0..1 quickplay_queue
  1 ── N match_players N ── 1 matches
matches
  1 ── 2 match_players
  1 ── N match_selections
  1 ── N match_events
```

## Límites de privacidad
- `match_selections` y `matches.state` son privados.
- `PublicMatchView` y `PrivatePlayerView` son proyecciones, no tablas expuestas directamente.
- Realtime publica payloads derivados y allowlisted; no replica filas privadas completas.

## Fuera de alcance
No existen todavía rooms, perfiles persistentes, deckbuilder, replay, spectator ni tablas ranked.
