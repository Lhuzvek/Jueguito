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
- Cobertura de efectos Tie+1 simultáneos, victoria de ambos jugadores y rondas consecutivas con mazos cortos
- Test de integridad i18n que recorre las 30 cartas en ES/EN/PT y exige nombre, elemento, tipo, rareza y efecto visibles
- Regresión explícita de que inglés conserva nombres canónicos mientras español y portugués localizan nombre y elemento

## Tests de seguridad futuros
- validación de inputs
- payloads inválidos
- abuso de API
- casos de sesión inválida
- rate limiting básico

## Gates de testing antes de implementar Fase 3
- Unit tests de proyección: `PublicMatchView` nunca contiene manos o selecciones pendientes
- Unit tests de proyección privada: cada jugador recibe solo su mano, selección y errores
- Tests de autorización de room, match, snapshots y canales privados
- Tests de intención válida, carta inexistente, carta fuera de mano, ronda inválida y match finalizado
- Tests de idempotencia, concurrencia y doble selección
- Tests contractuales de schemas API y todos los event envelopes
- Tests de orden, duplicación, gap de versión, snapshot y reconexión
- Tests de integración server-authoritative comparando resolución online con el motor puro
- Tests de filtrado de logs para impedir tokens, manos completas o selecciones no reveladas
- Tests end-to-end de lobby → match → selección → reveal → resolución → revancha

Ninguna implementación online se considera lista sin estos gates y sin resolver la deuda crítica de dependencias para producción pública.

## Gates específicos del stack Supabase
- Ejecutar migraciones y tests contra un entorno Supabase local/efímero, nunca contra producción.
- Probar RLS con jugador A, jugador B, guest ajeno y service role diferenciados.
- Probar autorización negativa de topics `room:*`, `match:*` y `player:*`.
- Probar que fallar persistencia impide emitir `round_resolved`.
- Probar rehidratación desde snapshot cuando Broadcast se pierde, duplica o reordena.
- Probar abuso de anonymous sign-up, rate limits, expiración y limpieza de guests.

## Tests de CI
- pipeline debe ejecutar lint, typecheck, tests y build
- los PRs deben quedar bloqueados si alguno falla

## Coverage futuro
- establecer umbral mínimo de cobertura una vez el proyecto crezca
- priorizar motor de juego, validación y endpoints críticos

## Tests de regresión para balance
- revisar cambios de cartas y efectos con pruebas específicas
- documentar impacto de balance y rollback
