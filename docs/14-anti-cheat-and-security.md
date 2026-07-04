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

## Privacidad de mano en el modo online futuro
- No confiar en ocultar cartas con CSS, React, estado visual o DevTools
- No enviar al cliente la mano ni la selección pendiente del rival
- No resolver daño, efectos, robos o victoria en el cliente
- No aceptar una selección si la carta no pertenece a la mano del jugador autorizado
- No emitir eventos realtime con manos o selecciones privadas al canal público del match
- Usar canales privados por jugador o payloads individualizados, filtrados y autorizados server-side
- Revelar ambas cartas únicamente después de que el servidor valide las selecciones y resuelva la ronda
- Mantener el historial público limitado a información de rondas ya resueltas
- Limitar inspectores, previews y estados de drag del cliente a cartas propias o cartas ya reveladas públicamente
- Prohibir en tipos, snapshots, stores y props del cliente `enemyHand`, `enemySelectedCard` y `futureDraw` antes del reveal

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

## Validaciones obligatorias para Fase 3 futura
- Autenticar la sesión o credencial guest antes de cualquier room, match o canal
- Derivar `playerId` desde la sesión, no desde un payload confiado
- Validar pertenencia del jugador al room y match
- Validar schema, tamaño, ronda esperada y fase `waiting_for_selections`
- Validar que la carta existe y pertenece a la mano autoritativa del jugador
- Aplicar idempotencia y protección contra replay/doble selección
- Resolver daño, efectos, robos, descarte y victoria exclusivamente en servidor
- Persistir evento/snapshot antes de emitir confirmación pública de resolución
- Proyectar payloads mediante allowlist y probar que el canal público nunca contiene manos o selecciones pendientes
- Ignorar expiraciones o PASS declarados por cliente; cualquier timeout futuro se decide contra tiempo autoritativo del servidor

## Controles específicos de Supabase
- Activar RLS en toda tabla expuesta y en autorización de Broadcast/Presence.
- Tratar anonymous users como identidades autenticadas temporales, no como acceso público anónimo.
- Mantener `SUPABASE_SERVICE_ROLE_KEY` exclusivamente server-side y con uso mínimo/auditable.
- No otorgar al cliente escritura directa sobre estado canónico, resultados o snapshots.
- Aplicar CAPTCHA/Turnstile, rate limiting y limpieza programada para evitar abuso de guest users.
- Preferir Broadcast privado con payload explícito; prohibir Postgres Changes sobre tablas que contengan manos, selecciones o snapshots internos.
- El schema quickplay deja tablas canónicas sin políticas cliente; solo Route Handlers con service role acceden después de validar el JWT guest.
- La proyección está cubierta por una regresión que impide serializar mano/selección rival y nombres de campos privados prohibidos.

## Threat cases mínimos para pruebas
- Acceso a room/match ajeno y suscripción a `player:{otroPlayerId}`
- Carta inexistente, carta del rival o carta ya descartada
- Selección para ronda vieja/futura o match terminado
- Dos selecciones concurrentes y retry con igual/distinta idempotencyKey
- Payload malformado, sobredimensionado o con campos privados inyectados
- Evento público que accidentalmente contiene mano o selección pendiente
- Reconexión intentando obtener snapshot privado ajeno
- Reordenamiento, duplicación o pérdida de eventos realtime
