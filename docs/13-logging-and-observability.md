# 13. Logging and Observability

## Requerimientos del MVP
- Registrar eventos de partida
- Capturar errores de motor
- Medir ejecución de tests
- Permitir reconstruir una partida completa desde logs

## Estructura mínima de log
- matchId
- roundNumber
- playerASelection
- playerBSelection
- values of combat
- damage applied
- effect applied
- final hp after round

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
