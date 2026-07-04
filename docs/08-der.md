# 08. DER

## Estado
DER conceptual de Fase 3. No representa tablas creadas ni migraciones aplicadas.

## Relaciones candidatas

```text
auth.users (Supabase Auth)
  1 ── 1 guest_profiles
guest_profiles
  1 ── N room_members N ── 1 rooms
rooms
  1 ── 0..1 matches
matches
  1 ── 2 match_players
  1 ── N card_instances
  1 ── N round_selections
  1 ── N round_results
  1 ── N match_events
  1 ── N match_snapshots
guest_profiles
  1 ── N idempotency_records
```

## Límites de privacidad
- `round_results` contiene únicamente información ya pública.
- `round_selections`, manos en `card_instances` y snapshots internos son privados.
- `PublicMatchView` y `PrivatePlayerView` son proyecciones, no tablas expuestas directamente.
- Realtime publica payloads derivados y allowlisted; no replica filas privadas completas.

## Próximo paso de diseño
Definir columnas, claves, enums, retención, políticas RLS, constraints e índices antes de crear la primera migración Supabase.
