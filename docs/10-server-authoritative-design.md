# 10. Server Authoritative Design

## Estado
Primer corte implementado en Route Handlers y migración Supabase, validado end-to-end contra Supabase local. Sigue pendiente configurar y endurecer un ambiente remoto.

## Principio
El servidor será la única fuente de verdad del match. El cliente enviará intenciones y presentará vistas autorizadas; nunca decidirá resultados.

## Límite con el prototipo local
- La UI local ejecuta el motor y accede al estado completo solo para QA en una máquina.
- Ese flujo no define contratos online ni controles de seguridad.
- El motor puro se reutilizará del lado autoritativo sin mover reglas a componentes React.
- La evolución local aprobada reemplazará el control de ambos lados por una perspectiva elegida y un bot simple detrás de `MatchService`; todavía no está implementada.

## Estado interno y proyecciones
- El servidor mantiene un estado interno completo no serializable directamente hacia clientes.
- `PublicMatchView` es una proyección común para participantes autorizados.
- `PrivatePlayerView` es una proyección distinta para cada jugador.
- Toda respuesta, snapshot y evento se construye desde una allowlist de campos; no se elimina información sensible después de serializar.

## Pipeline obligatorio de una intención
1. Autenticar sesión o credencial guest.
2. Autorizar pertenencia a room y match.
3. Validar schema, tamaño, tipos e `idempotencyKey`.
4. Validar que el match sigue activo y la ronda espera selección.
5. Validar que la carta existe y pertenece a la mano del jugador.
6. Rechazar selección duplicada conflictiva o replay; aceptar retry idempotente.
7. Guardar selección de forma privada sin emitirla al canal público.
8. Cuando ambas selecciones existen, resolver daño, efectos, robos y victoria en el servidor.
9. Persistir evento autoritativo y snapshot versionado antes de notificar éxito público.
10. Proyectar y emitir vistas pública/privadas filtradas.

La implementación usa RPCs para registrar/reclamar y ejecuta `resolveRound` exclusivamente dentro del Route Handler. El navegador no importa el engine en el flujo quickplay.

## Estado de ronda futuro
- `waiting_for_players`
- `waiting_for_selections`
- `ready_to_resolve`
- `resolved`
- `finished`

Las transiciones solo pueden producirse server-side. `both_players_selected` revela readiness, no contenido.

## Persistencia conceptual
- Event log append-only para acciones aceptadas y resultados autoritativos.
- Snapshot versionado después de cada ronda resuelta y al terminar el match.
- Escritura atómica o transaccional entre cambio de estado, evento y versión.
- Restricción de unicidad por `matchId + roundNumber + playerId` para selección activa.
- Supabase PostgreSQL fue elegido; schema, retención y estrategia transaccional todavía deben diseñarse.

## Responsabilidades aprobadas
- Route Handlers: autenticar, autorizar, validar schemas/idempotencia y ejecutar el motor.
- PostgreSQL: constraints, estado canónico, eventos y snapshots versionados.
- Supabase Auth: identidad anonymous/guest.
- Supabase Realtime: Broadcast privado y Presence posteriores a la persistencia.
- Cliente: enviar intenciones, presentar vistas y rehidratar desde snapshot ante duda.

El cliente nunca calcula daño, ganador, efectos, robos ni resultado. Puede secuenciar visualmente un resultado recibido —reveal, efectos, HP y robos—, pero esa presentación no crea ni modifica estado canónico.

## Timer y futura intención PASS
- Todo deadline o timeout se calcula y aplica server-side; el reloj cliente es solo una representación corregible.
- La arquitectura de comandos debe permitir agregar nuevas intenciones discriminadas sin debilitar validación, idempotencia o autorización.
- PASS y timeout→PASS permanecen sin aprobar como regla: no se aceptarán ni emitirán hasta actualizar reglas, contratos y tests.

## Fallos y recuperación
- Un retry con la misma `idempotencyKey` devuelve el resultado original sin duplicar la acción.
- Si persiste el evento pero falla la emisión realtime, los clientes recuperan estado mediante snapshot.
- Si el servidor no puede persistir la resolución, no publica `round_resolved`.
- La reconexión nunca cambia la selección ni resuelve una ronda por sí sola.
