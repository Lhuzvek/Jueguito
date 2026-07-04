# 17. Testing Strategy

## Cobertura recomendada
- Tests unitarios para el motor de juego
- Tests de reglas elementales
- Tests de resolución de rondas
- Tests de fin de partida
- Tests de revancha

## Implementación actual
- Vitest
- Tests puros sin React
- Validación de lógica de juego independiente de UI
- Regresiones del orden de fin de ronda: descarte, Draw1 extra y robo normal
- Cobertura del límite de mano, mazo vacío, historial y conservación del daño al resolver robos
- Validación de cartas inexistentes y cartas que no pertenecen a la mano del jugador
- Cobertura de efectos Tie+1 simultáneos, victoria del jugador B y rondas consecutivas con mazos cortos

## Cobertura pendiente tras Fase 1
- Añadir una regresión explícita de victoria del jugador A mediante `resolveRound`; la dirección está implementada, pero la suite solo prueba de forma explícita la victoria del jugador B

## Tests de seguridad futuros
- validación de inputs
- payloads inválidos
- abuso de API
- casos de sesión inválida
- rate limiting básico

## Tests de CI
- pipeline debe ejecutar lint, typecheck, tests y build
- los PRs deben quedar bloqueados si alguno falla

## Coverage futuro
- establecer umbral mínimo de cobertura una vez el proyecto crezca
- priorizar motor de juego, validación y endpoints críticos

## Tests de regresión para balance
- revisar cambios de cartas y efectos con pruebas específicas
- documentar impacto de balance y rollback
