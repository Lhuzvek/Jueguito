# 14. Anti-Cheat and Security

## Principios
- No confiar en el cliente
- Validar todo en el servidor en fases futuras
- Mantener reglas del juego en un motor puro y testeable

## Riesgos del MVP local
- Manipulación del frontend
- Estado alterado localmente
- Uso indebido de la lógica del juego en la UI

## Mitigaciones
- Separar la lógica del motor de la UI
- Evitar lógica crítica en componentes
- Mantener el estado del juego en estructuras simples y explícitas
- Preparar el diseño para una arquitectura server-authoritative en el futuro

## Recomendación para la siguiente fase
Cuando haya backend, toda acción de juego debe validarse en el servidor antes de aplicar cambios al estado global.

## Mapeo con OWASP Top 10
- Broken Access Control: validar pertenencia a room, match o tournament.
- Injection: validar inputs y payloads.
- Security Misconfiguration: headers y variables seguras.
- Identification and Authentication Failures: guest sessions seguras y auth futura.
- Security Logging and Monitoring Failures: logs de seguridad y trazabilidad.

## Rate limiting
Aplicar límites para acciones costosas como crear sala, entrar a una sala, enviar movimientos, quickplay y crear torneos.

## Threat model inicial
- Abuso de matchmaking
- Reintentos de manipular movimientos del juego
- Repetición de acciones por cliente malicioso
- Uso de nicknames ofensivos o duplicados
- Intentos de acceso no autorizado a partidas

## Controles para ranked futuro
- Validación de sesión
- Rate limit por IP o session
- Trazabilidad de partidas y resultados
- Limites de reentrada y replays maliciosos

## Controles de sesión guest
- sessionId temporal
- expiración de sesión
- invalidación al cerrar o desconectar
- protección contra fixation
