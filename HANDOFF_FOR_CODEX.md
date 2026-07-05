# Handoff para Codex

## Contexto del proyecto
Este proyecto es un juego web de cartas 1v1, con un sistema elemental original, inspirado conceptualmente en duelos elementales simples. No usa marcas, personajes, assets, nombres ni reglas protegidas de ninguna IP.

El objetivo es crecer desde un MVP local hacia un producto más completo en etapas posteriores:
- quickplay
- salas privadas
- torneos hasta 16 amigos
- cuentas opcionales
- colección de cartas
- mazos editables
- ranked
- temporadas
- balance patches
- analytics
- dashboard admin

Hoy el foco es mantener una base prolija, limpia y escalable para continuar sin introducir deuda innecesaria.

## Estado actual real del proyecto
- Fase 1 del motor local puro cerrada y verificada.
- Fase 2 UI local cerrada formalmente con observaciones el 2026-07-03.
- Git inicializado.
- Primer commit base creado.
- Documentación completa en /docs.
- CI/CD base creado.
- Quality gates documentados.
- OWASP baseline documentada.
- Security audit con deuda conocida.
- Motor local implementado.
- UI local implementada.
- Fase 2 iniciada con tablero local responsive, selección clara, estadísticas, desglose de cálculo, historial renovado y victoria/revancha mejoradas.
- El tablero usa rival arriba, jugador local abajo, manos horizontales, pilas visuales y campo central con preparación boca abajo y revelación simultánea.
- El layout de QA está compactado para evitar alturas y overflow innecesarios; el historial es plegable y lateral solo cuando el ancho lo permite.
- La UI local es solo una herramienta de testing/QA en una máquina y puede mostrar ambas manos; no representa la UX online final.
- El futuro modo online debe separar estado público y vista privada por jugador; jamás debe enviar la mano o selección pendiente del rival al cliente.
- El motor no fue modificado durante Fase 2.
- UI localizada en ES/EN/PT con español por defecto, selector global y preferencia `jueguito.language` en `localStorage`.
- Los textos visibles, nombres de las 30 cartas y elementos están localizados en ES/EN/PT; inglés conserva nombres canónicos y nunca deben traducirse los IDs internos.
- La presentación localizada de cartas se centraliza en `src/lib/i18n/cardPresentation.ts` y su cobertura debe mantenerse exhaustiva.
- La dirección UX futura busca un TCG moderno y legible: vista ampliada, drag & drop accesible, historial lateral compacto, mobile horizontal prioritario y vertical funcional, feedback claro y victoria más satisfactoria.
- Estas mejoras no están implementadas ni deben abordarse juntas; son guía para tareas futuras pequeñas.
- La creación de mazos personalizados es una expansión posterior al online estable.
- Filosofía innegociable: juego original, simple de aprender, táctico y rápido; UI limpia, información clara, cartas físicas y reveal como momento central.
- ADR-013 dirige el futuro modo local hacia perspectiva Player A/B contra bot simple con la misma UI y `MatchService` del online; todavía no está implementado.
- ADR-014 exige que reveal, efectos, HP y robos se animen en secuencia sin que el cliente calcule resultados.
- PASS y timeout→PASS siguen en exploración. No son reglas, comandos ni eventos vigentes.
- ADR-015 prioriza quickplay online sin lobby: guest → cola FIFO → primer rival → match.
- Ya existen SDK/CLI Supabase, configuración local, migración quickplay, Route Handlers, vistas filtradas y UI por jugador.
- El smoke local pasó con dos guests, RLS, errores privados, idempotencia, resolución server-side y Broadcast a ambos jugadores.
- Quickplay usa 16 cartas base mezcladas independientemente; el modo QA local mantiene 20.
- El duelo quickplay usa el rebuild elemental: cartas premium procedurales, overlay, drag/drop, battlefield cinematográfico, timeline y drawer mobile.
- La secuencia visual `prepared → reveal → impact → settled` presenta el snapshot sin calcular daño ni alterar autoridad.
- Overlay/Esc, drag/drop, desktop y mobile fueron comprobados headless; automatización browser-level sigue pendiente.
- Un polish posterior convirtió el duelo en una arena visual continua con borde cálido del rival, borde frío del jugador, HP dominantes, fracturas SVG/CSS originales, cartas con doble marco y resumen elemental del historial. No introdujo lógica ni dependencias.
- Deployment Cloud preparado parcialmente: Supabase `rndhqcishwmvnodtssju` está vinculado, migrado y con Anonymous Auth verificado. Vercel tiene las tres variables cifradas solo para Preview y ningún deployment activo, porque los intentos CLI sin remoto Git fueron clasificados como Production y se eliminaron.
- Quickplay requiere en runtime `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. No desplegar públicamente mientras siga el audit crítico de Next.js.
- Preparación documental de Fase 3 completada: contratos públicos/privados, canales, eventos, snapshots, reconexión, validaciones, logs y gates de testing.
- No hay implementación de Fase 3: sin backend, realtime, base de datos, salas ni persistencia.
- Stack de Fase 3 aprobado en ADR-012: Supabase DB/Auth anonymous/Realtime, Route Handlers en Vercel y PostgreSQL como fuente de verdad.
- No hay Supabase configurado, dependencias agregadas, schema ni migraciones; el siguiente paso es documentar modelos/tablas/RLS/constraints.
- Tests del engine existentes.
- Robo de fin de ronda corregido y cubierto: descarte, Draw1 extra y robo normal con límite de mano.
- Selecciones inválidas cubiertas: el engine rechaza cartas inexistentes o ajenas a la mano del jugador.
- Build funcionando.
- Docs check funcionando.
- Lint y typecheck funcionando.

### Deuda conocida de seguridad
- security:audit falla por deuda conocida.
- 2 vulnerabilidades detectadas.
- 1 crítica en Next.js.
- 1 moderada en PostCSS.
- No se aplicó npm audit fix --force.
- La deuda no bloquea el desarrollo local, pero sí bloquea producción pública hasta resolverse.

## Estado de checks
Resultado verificado al cierre de Fase 2:
- lint: aprobado
- typecheck: aprobado
- test: aprobado
- build: aprobado
- docs:check: aprobado
- security:audit: falla por deuda conocida

### Observaciones de cierre de Fase 2
- No existe todavía una suite automatizada DOM/visual para componentes React; la UI se validó mediante lint, typecheck, build y QA local.
- La deuda crítica de Next.js y moderada de PostCSS bloquea cualquier producción pública.
- La UI compartida muestra ambas manos solo para testing local y no puede reutilizarse como contrato de datos online.

## Tests actuales
- 3 archivos de tests.
- 20 tests totales pasaron en la última corrida general.
- Tests actuales del engine: 15.
- Tests de presentación localizada: 2.

### Qué validan los tests del engine
- daño exacto
- guard reduciendo daño
- draw
- robo normal para ambos jugadores al final de ronda
- Draw1 como robo extra sin superar el límite de mano
- descarte de cartas jugadas antes de los robos
- conservación del historial y del daño durante los robos
- victoria al finalizar al oponente
- check de fin por HP 0
- draw con mazo vacío
- revancha
- carta inexistente y carta fuera de la mano
- empate con Tie+1 en ambos jugadores
- victoria explícita del jugador A
- victoria explícita del jugador B
- mazos cortos durante rondas consecutivas

## Estructura importante
- docs/
- src/
  - app/
  - components/
  - data/
  - lib/
    - game/
  - tests/
- .github/
- scripts/

La lógica de juego debe vivir en src/lib/game y no dentro de componentes React.

## Documentos que Codex debe leer primero
1. docs/20-ai-handoff.md
2. docs/03-rules-spec.md
3. docs/04-card-system-and-balance.md
4. docs/05-technical-architecture.md
5. docs/17-testing-strategy.md
6. docs/21-owasp-security-baseline.md
7. docs/22-ci-cd-pipeline.md
8. docs/23-quality-gates.md
9. docs/24-branching-and-release-strategy.md
10. docs/19-roadmap.md

## Reglas cerradas del MVP
- Vida inicial: 10.
- Mazo: 20 cartas.
- Mano inicial: 4.
- Límite de mano: 5.
- Elección simultánea.
- Ambos jugadores usan mazo base en MVP.
- Resolución por valor de combate.
- Bonus elemental:
  - +2 ventaja
  - -2 desventaja
  - 0 neutral
- Efectos:
  - Win+1
  - Guard1
  - Draw1
  - Tie+1
- Revancha reinicia partida.
- No hay realtime todavía.
- No hay base de datos todavía.
- No hay ranked todavía.

## Reglas permanentes para Codex
1. Antes de tocar código, leer HANDOFF_FOR_CODEX.md y docs/20-ai-handoff.md.
2. Todo cambio de código debe actualizar documentación relacionada.
3. Todo cambio relevante debe actualizar docs/CHANGELOG.md.
4. Decisiones importantes deben registrarse en docs/DECISIONS.md.
5. Si cambia algo grande, actualizar docs/20-ai-handoff.md.
6. No cambiar reglas del juego sin actualizar docs y tests.
7. No implementar features fuera de alcance.
8. No meter realtime antes de estabilizar motor y UI local.
9. No meter ranked sin OWASP, anti-cheat, logs, tests, CI y rollback.
10. No hardcodear secretos.
11. No usar NEXT_PUBLIC_ para claves privadas.
12. No usar assets ni contenido con copyright.
13. No usar npm audit fix --force sin análisis previo.
14. No marcar una tarea como terminada si falla lint, typecheck, test, build o docs:check.
15. security:audit puede fallar solo por la deuda conocida ya documentada, pero debe reportarse siempre.
16. No usar la visibilidad de React/CSS como control de privacidad; en online, filtrar manos y selecciones server-side antes de emitir respuestas, snapshots o eventos.
17. Realtime no es fuente de verdad: persistir snapshot/evento en PostgreSQL antes de emitir Broadcast privado.
18. No usar Postgres Changes sobre tablas privadas completas ni exponer `SUPABASE_SERVICE_ROLE_KEY` al cliente.
19. Todo texto nuevo visible para jugadores debe usar una key de i18n presente en ES/EN/PT.
20. Drag & drop nunca debe ser la única interacción; conservar alternativa para click/tap, teclado y tecnologías asistivas.
21. Inspectores y previews online solo pueden usar cartas propias o información ya revelada públicamente.
22. El cliente nunca calcula daño, ganador, efectos, robos, resultado ni expiración de timer; solo presenta datos autoritativos.
23. Si una tarea contradice la filosofía, privacidad o arquitectura, detenerse y proponer alternativas antes de modificar código.

## Comandos útiles
```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run docs:check
npm run security:audit
git status --short
git log --oneline -5
```

## Próximo paso recomendado para Codex
Antes de implementar features, Codex debe auditar el repo recién recibido:

```bash
git status --short
npm run lint
npm run typecheck
npm test
npm run build
npm run docs:check
npm run security:audit
```

Después debe responder:
- estado real del proyecto
- checks que pasan/fallan
- deuda conocida
- próximos pasos recomendados

Siguiente tarea recomendada:
- versionar automatización browser-level y ejecutar auditoría de accesibilidad
- hacer QA específico en tablet y celulares físicos, especialmente horizontal
- probar carga, concurrencia y recuperación de eventos/leases antes de preview público
- recordar que esta UI compartida es para QA local y no debe convertirse directamente en la vista online
- no avanzar a realtime, salas, quickplay, torneos ni ranked sin aprobación
- no implementar todavía múltiples cartas, apoyos, preparación, combos ni efectos defensivos nuevos; son solo ideas futuras
