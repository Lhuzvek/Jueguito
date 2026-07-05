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
- 23 tests totales: 18 de juego, 2 de i18n y 3 de contratos/proyección online.
- Cobertura del mazo quickplay de 16 cartas, privacidad de mano/selección y rechazo de viewers ajenos.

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

`npm run test:online:local` valida con Supabase y Next activos: Auth anonymous, cola FIFO, vistas por jugador, bloqueo RLS directo, viewer ajeno, carta inválida, retry idempotente/conflictivo, resolución server-side y Broadcast privado para ambos guests.

El smoke es exclusivo para entornos de prueba: exige service role y limpia `quickplay_queue` al comenzar para evitar interferencia de sesiones residuales. Nunca debe ejecutarse contra producción.

`npm run supabase:lint` también pasa sin errores de schema en el stack local.

## Validación del rebuild visual
- Smoke headless con dos navegadores reales hasta el tablero quickplay.
- Capturas inspeccionadas en viewport desktop 1440×1000 y mobile 390×844.
- Overlay verificado: apertura por carta, foco inicial y cierre con Esc.
- Drawer de historial verificado en mobile.
- Drag/drop sintético sobre DOM verificado contra API real: la selección queda privada y el jugador pasa a espera.
- `prefers-reduced-motion` reduce animaciones y transiciones globalmente.

Esta cobertura fue ejecutada manualmente durante el rebuild; queda como deuda convertirla en tests browser-level versionados en CI.

El polish posterior de arena unificada se verificó con lint/typecheck y repitiendo el smoke online completo contra Supabase local. La inspección visual responsive continúa siendo un gate manual mientras no exista una suite de regresión visual versionada.

Siguen pendientes pruebas de carga/concurrencia alta, navegador automatizado, pérdida/reordenamiento de eventos y ambiente remoto; bloquean declarar el online listo para producción.

## Tests de CI
- pipeline debe ejecutar lint, typecheck, tests y build
- los PRs deben quedar bloqueados si alguno falla

## Coverage futuro
- establecer umbral mínimo de cobertura una vez el proyecto crezca
- priorizar motor de juego, validación y endpoints críticos

## Tests de regresión para balance
- revisar cambios de cartas y efectos con pruebas específicas
- documentar impacto de balance y rollback
