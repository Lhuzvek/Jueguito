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
- Cierre formal con observaciones: deuda de seguridad de dependencias para producción y test explícito de victoria del jugador A pendiente

## Fase 2 — En progreso
- Primera iteración del tablero local completada: jerarquía visual, selección de cartas, estado de jugadores, cálculo de ronda, historial, victoria y responsive básico
- Tablero de duelo vertical incorporado: rival arriba, jugador local abajo, pilas de mazo/descarte, cartas preparadas boca abajo y revelación simultánea en el centro
- Layout compacto aplicado para QA: cartas y zonas más bajas, manos con scroll horizontal e historial plegable/lateral solo cuando hay espacio
- Continuar refinamiento visual y validación manual de UX sin cambiar reglas
- La UI de esta fase es una herramienta de testing/QA en una sola máquina; no representa la UX ni el modelo de privacidad online

## Exploración futura de gameplay — No planificada
- Investigar 2 o 3 cartas simultáneas, apoyos, preparación, combos y defensas complejas solo después de una decisión explícita de producto
- No forma parte de Fase 2 y no debe implementarse sin actualizar reglas, balance, motor, tests y documentación

## Fase 3
- Preparar arquitectura para salas y matchmaking
- Diseñar contratos públicos/privados por jugador antes de implementar cualquier transporte online

## Fase 4
- Añadir realtime y backend
- Implementar filtrado server-side, eventos públicos de match y eventos privados por jugador

## Fase 5
- Incorporar torneos y funciones sociales
