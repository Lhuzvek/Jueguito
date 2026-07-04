# 13. Logging and Observability

## Requerimientos del MVP
- Registrar eventos de partida
- Capturar errores de motor
- Medir ejecución de tests
- Permitir reconstruir una partida completa desde logs

## Estructura mínima de log
- matchId
- roundNumber
- selecciones de ambos jugadores solo en trazas internas protegidas y nunca en logs de cliente o canales públicos antes de la revelación
- values of combat
- damage applied
- effect applied
- final hp after round

## Privacidad y acceso a trazas
- Los logs públicos o accesibles desde el cliente solo pueden contener información ya revelada
- Las selecciones pendientes y manos son datos privados de partida y deben excluirse de telemetría frontend, mensajes de error y payloads públicos
- Si la reconstrucción operativa exige registrar selecciones, deben almacenarse server-side con acceso restringido, retención definida y marca temporal de cuándo fueron reveladas
- No incluir snapshots privados completos si un identificador de carta y metadata mínima son suficientes para diagnóstico

## Logs de seguridad OWASP
- Registrar eventos de autorización fallida o intentos de abuso.
- Evitar loguear secretos, tokens ni claves.
- Incluir requestId o correlationId en eventos críticos.
- Mantener trazabilidad de acciones de partidas y cambios de estado.

## Trazabilidad CI/CD
- El pipeline debe registrar el resultado de build, tests, lint y seguridad.
- Los deploys deben dejar trazabilidad de versión y commit.

## Futuro
- Logs estructurados
- Métricas de partidas
- Trazas de matchmaking y torneos
- Alertas de error

## Logging mínimo antes de implementar Fase 3
- `requestId`, `eventId`, `matchId`, `roomId` cuando aplique, `roundNumber`, `stateVersion` y tipo de evento
- actor interno o pseudónimo autorizado, nunca tokens ni credenciales
- resultado de autenticación/autorización y código de rechazo estable
- `idempotencyKey` hasheada o identificador correlacionable seguro
- transición de estado anterior/nueva y duración de resolución del motor
- éxito o fallo de persistencia y publicación realtime
- desconexión, reconexión, gap de versión y recuperación por snapshot

## Métricas mínimas futuras
- selecciones aceptadas/rechazadas por código
- latencia desde segunda selección hasta `round_resolved`
- tasa de reintentos idempotentes y eventos duplicados descartados
- reconexiones exitosas/fallidas y gaps de snapshot
- errores de autorización y suscripciones denegadas

Los logs operativos con cartas privadas deben estar restringidos; dashboards generales solo usan agregados o información ya pública.

## Observabilidad del stack aprobado
- Correlacionar request de Vercel, escritura PostgreSQL y Broadcast mediante `requestId`, `eventId` y `stateVersion`.
- Medir por separado fallo de persistencia y fallo de publicación Realtime.
- Alertar cuando un Broadcast queda detrás del último snapshot persistido.
- Registrar denegaciones RLS sin incluir JWT, service role, mano o selección privada.
- Auditar tareas de limpieza de anonymous users y rooms expiradas sin almacenar datos innecesarios.
