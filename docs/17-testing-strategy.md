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
