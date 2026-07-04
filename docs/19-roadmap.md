# 19. Roadmap

## Fase 0
- Definir reglas y cartas del MVP

## Fase 0.5
- Definir baseline OWASP
- Preparar CI/CD y quality gates
- Establecer estrategia de branching y release
- Documentar seguridad y observabilidad desde el inicio

## Fase 1 — Completada
- Prototipo local 1v1 y motor puro implementados y verificados
- Cobertura simétrica de victoria para ambos jugadores y 18 tests totales verificados

## Fase 2 — Completada con observaciones
- Primera iteración del tablero local completada: jerarquía visual, selección de cartas, estado de jugadores, cálculo de ronda, historial, victoria y responsive básico
- Tablero de duelo vertical incorporado: rival arriba, jugador local abajo, pilas de mazo/descarte, cartas preparadas boca abajo y revelación simultánea en el centro
- Layout compacto aplicado para QA: cartas y zonas más bajas, manos con scroll horizontal e historial plegable/lateral solo cuando hay espacio
- La UI de esta fase es una herramienta de testing/QA en una sola máquina; no representa la UX ni el modelo de privacidad online
- Observaciones: no existe todavía una suite automatizada de componentes/visual y continúa la deuda de seguridad de Next.js/PostCSS antes de producción pública

### Mejora posterior de UI local
- Localización ES/EN/PT incorporada con español por defecto, selector global y persistencia local de preferencia
- Localización visual del catálogo completada: 30 nombres de cartas, elementos, tipos, rarezas y efectos en ES/EN/PT, sin cambiar IDs ni datos canónicos
- No cambia reglas, motor ni el cierre funcional de Fase 2

## Exploración futura de gameplay — No planificada
- Investigar 2 o 3 cartas simultáneas, apoyos, preparación, combos y defensas complejas solo después de una decisión explícita de producto
- No forma parte de Fase 2 y no debe implementarse sin actualizar reglas, balance, motor, tests y documentación

## Fase 3 — Preparación documental completada; implementación no iniciada
- Definidas `PublicMatchView` y `PrivatePlayerView` versionadas
- Definidos lobby privado, selección simultánea, snapshots, reconexión y validaciones server-authoritative
- Definidos canales `room:{roomId}`, `match:{matchId}` y `player:{playerId}` con eventos públicos/privados
- Definidos logs, threat cases y gates de testing previos a implementación
- No existen todavía backend, realtime, base de datos, salas, quickplay ni persistencia
- Próximo paso requiere aprobación explícita de alcance, tecnología, seguridad y rollout antes de escribir código

### Orden aprobado de ejecución futura
1. Sprint 1: contratos compartidos sin implementación (`OnlineMatchState`, vistas, comandos y eventos).
2. Sprint 2: interfaz `MatchService` e implementación en memoria, sin Supabase ni realtime; comandos discriminados extensibles, sin implementar PASS.
3. Sprint 3: modo local por perspectiva contra bot simple y lobby local consumiendo exclusivamente `MatchService`.
4. Sprint 4.1: schema, RLS, constraints, índices y migraciones Supabase.
5. Sprint 4.2: sesiones guest y controles de abuso.
6. Sprint 4.3: salas privadas y Route Handlers.
7. Sprint 4.4: comandos server-authoritative, snapshots, idempotencia y concurrencia.
8. Sprint 4.5: Broadcast privado, Presence y reconexión.
9. Sprint 4.6: tests de RLS, API, privacidad y flujo online.
10. Recién después evaluar quickplay.

Cada sprint debe entregarse y revisarse por separado. La UI dependerá de `MatchService`, no de una implementación concreta; la segunda selección válida disparará la resolución internamente y no desde la UI.

## Dirección UX posterior — No implementada
- Inspección ampliada de cartas mediante click, teclado o tap
- Drag & drop hacia la zona de juego con feedback claro y alternativa accesible
- Layout definitivo para desktop y mobile, priorizando mobile horizontal sin abandonar vertical
- Historial compacto en panel lateral izquierdo; detalle mediante hover/focus/tap y menú en vertical
- Comunicación visual más clara de efectos, daño y cambios de estado
- Victoria con animaciones y VFX originales, respetando preferencias de movimiento reducido
- Creación de mazos personalizados en una fase posterior a la estabilización online

Estos objetivos son guía de producto, no alcance aprobado para Sprint 1 ni autorización para implementarlos juntos.

### Secuencia sugerida de entregas UX pequeñas
1. Migrar el duelo local a vista propia contra bot, sin cambiar su presentación visual.
2. Definir el state machine de presentación del reveal separado del resultado del engine.
3. Incorporar inspección ampliada y accesible de cartas.
4. Incorporar drag & drop con alternativa click/tap/teclado.
5. Refinar layout definitivo e historial responsive.
6. Añadir feedback, VFX de reveal/victoria y tensión visual original.

PASS, timer con timeout, deckbuilding, ranked, matchmaking, estadísticas, replay y espectador requieren decisiones y tareas separadas; no forman parte automática de esos pasos.

## Fase 4
- Añadir realtime y backend
- Implementar filtrado server-side, eventos públicos de match y eventos privados por jugador

## Fase 5
- Incorporar torneos y funciones sociales
