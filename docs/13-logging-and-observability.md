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
