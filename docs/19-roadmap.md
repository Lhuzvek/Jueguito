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

## Fase 3 — Quickplay online en implementación
- Definidas `PublicMatchView` y `PrivatePlayerView` versionadas
- Definidos lobby privado, selección simultánea, snapshots, reconexión y validaciones server-authoritative
- Definidos canales `room:{roomId}`, `match:{matchId}` y `player:{playerId}` con eventos públicos/privados
- Definidos logs, threat cases y gates de testing previos a implementación
- Primer corte implementado: contratos, migración, guest auth cliente, cola FIFO, Route Handlers, vistas filtradas, selección y resolución server-side.
- Validado end-to-end en Supabase local con dos guests, RLS y Broadcast privado.
- No existe ambiente remoto ni hardening de producción; por eso todavía no se considera listo para preview público.
- Salas privadas, códigos, ranked, matchmaking avanzado, timer y PASS quedan fuera de alcance.

### Orden aprobado de ejecución futura
1. Ejecutar QA visual en dos navegadores y agregar automatización browser-level.
2. Probar concurrencia/carga, pérdida de eventos y recuperación de leases.
3. Configurar un ambiente Supabase remoto controlado y repetir migración/smoke.
4. Resolver deuda crítica de dependencias y controles antiabuso antes de preview público.
5. Recién después evaluar reconexión endurecida, timer/PASS u otras modalidades.

Cada sprint debe entregarse y revisarse por separado. La UI dependerá de `MatchService`, no de una implementación concreta; la segunda selección válida disparará la resolución internamente y no desde la UI.

## Dirección UX — Primera versión implementada
- Inspección ampliada de cartas mediante click, teclado o tap — primera versión completada
- Drag & drop hacia la zona de juego con feedback y alternativa accesible — primera versión completada
- Layout elemental responsive para desktop y mobile — primera versión completada; requiere QA adicional en tablet/horizontal
- Historial compacto lateral y drawer mobile con detalle — primera versión completada
- Comunicación por fases de reveal, impacto, HP y resultado — primera versión completada
- Victoria/derrota con VFX CSS y movimiento reducido — primera versión completada
- Polish premium de arena continua, bordes elementales, HP centrales, fracturas originales, cartas con doble marco y timeline elemental — completado sin cambios de gameplay
- Creación de mazos personalizados en una fase posterior a la estabilización online

Estos objetivos son guía de producto, no alcance aprobado para Sprint 1 ni autorización para implementarlos juntos.

### Secuencia sugerida de entregas UX pequeñas
1. Automatizar smoke browser-level y auditoría de accesibilidad.
2. Hacer QA en tablets y mobile horizontal real.
3. Refinar transiciones de descarte/robo sin alterar snapshots.
4. Evaluar audio y partículas livianas solo con presupuesto de performance.
5. Migrar el QA local restante a la misma perspectiva de quickplay cuando vuelva a priorizarse.

PASS, timer con timeout, deckbuilding, ranked, matchmaking, estadísticas, replay y espectador requieren decisiones y tareas separadas; no forman parte automática de esos pasos.

## Fase 4
- Añadir realtime y backend
- Implementar filtrado server-side, eventos públicos de match y eventos privados por jugador

## Fase 5
- Incorporar torneos y funciones sociales
