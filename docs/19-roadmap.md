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

## Exploración futura de gameplay — No planificada
- Investigar 2 o 3 cartas simultáneas, apoyos, preparación, combos y defensas complejas solo después de una decisión explícita de producto
- No forma parte de Fase 2 y no debe implementarse sin actualizar reglas, balance, motor, tests y documentación

## Fase 3 — Próxima fase recomendada, no iniciada
- Preparar arquitectura para salas y matchmaking
- Diseñar contratos públicos/privados por jugador antes de implementar cualquier transporte online
- No implementar realtime, salas, quickplay ni persistencia sin una aprobación específica de alcance

## Fase 4
- Añadir realtime y backend
- Implementar filtrado server-side, eventos públicos de match y eventos privados por jugador

## Fase 5
- Incorporar torneos y funciones sociales
