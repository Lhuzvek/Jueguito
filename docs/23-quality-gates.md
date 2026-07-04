# 23. Quality Gates

## Quality gates obligatorios para PR
- lint pasa
- typecheck pasa
- tests pasan
- build pasa
- documentación actualizada
- changelog actualizado
- no secretos en repo
- no cambios fuera de alcance
- coverage mínimo futuro

## Gate de reglas de juego
Si cambia una regla:
- docs actualizados
- tests actualizados
- ejemplos actualizados
- balance revisado
- AI handoff actualizado

## Gate de cartas y balance
Si cambia una carta:
- card-system actualizado
- changelog actualizado
- versión de carta o balance patch documentado
- tests si cambia efecto
- impacto en métricas futuras documentado

## Gate de base de datos
Si cambia modelo:
- domain model actualizado
- database design actualizado
- DER actualizado
- migración documentada
- API/events actualizados si corresponde

## Gate de seguridad
Si cambia auth/session/API:
- threat considered
- validación server-side
- logs de seguridad
- tests de abuso básicos
- OWASP baseline actualizado si corresponde

## Gate de Fase 3 Supabase
- migraciones reproducibles y rollback documentado
- RLS habilitada y tests positivos/negativos aprobados
- constraints de selección, idempotencia y `stateVersion` verificadas
- `PublicMatchView` y `PrivatePlayerView` sin fugas cruzadas
- persistencia confirmada antes de Broadcast
- service role ausente del cliente
- límites, CAPTCHA y limpieza de guests definidos
- snapshots y reconexión probados ante pérdida/duplicación de eventos
- sin preview público ni producción mientras exista vulnerabilidad crítica conocida

## Gate de deploy
Antes de producción:
- build OK
- tests OK
- variables OK
- rollback definido
- changelog OK
- release notes OK
