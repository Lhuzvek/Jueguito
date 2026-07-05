# 20. AI Handoff

## Objetivo
Dejar la base del proyecto preparada para que otra instancia continúe el desarrollo sin depender de este chat.

## Resumen de estado
- La Fase 1 del motor local puro está cerrada y verificada con 18 tests totales, 15 del engine.
- La Fase 2 UI local quedó formalmente cerrada con observaciones el 2026-07-03.
- El proyecto ya tiene un prototipo local 1v1 funcional en Next.js con TypeScript.
- El motor de juego está separado de la UI y es testeable.
- Las cartas, elementos, reglas y efectos están centralizados.
- Los tests del motor ya cubren la lógica base del duelo.
- El fin de ronda descarta las cartas jugadas, aplica Draw1 como robo extra y luego da un robo normal a cada jugador, siempre respetando mano máxima y mazo disponible.
- El engine rechaza cartas inexistentes y cartas que no estén en la mano del jugador; las regresiones cubren además Tie+1 simultáneo, victoria de ambos jugadores y mazos cortos durante rondas consecutivas.
- Git fue inicializado y se creó el primer commit base documentado.
- La base del proyecto quedó documentada, con CI/CD, quality gates, OWASP y handoff para otra IA.
- Los checks de cierre pasan para lint, typecheck, tests, build y documentación; security:audit continúa fallando por la deuda conocida de Next.js y PostCSS.
- La Fase 2 comenzó con una primera iteración de UI local: tablero responsive, selección visible, estadísticas completas, desglose de ronda, historial mejorado y pantalla de victoria con revancha.
- El tablero local ahora organiza rival arriba, campo de duelo central y jugador local abajo; las selecciones aparecen boca abajo y se revelan juntas al resolver.
- El battlefield fue compactado para desktop y mobile: cartas más pequeñas, paneles bajos, manos horizontales e historial plegable que pasa al lateral en pantallas muy anchas.
- Esa UI local es solo una herramienta de testing/QA en una máquina: puede mostrar ambas manos y no representa la experiencia ni la seguridad del futuro modo online.
- Para online, cada cliente deberá recibir una vista pública del match y únicamente su vista privada; la mano y selección del rival nunca deben llegar al navegador.
- El motor no fue modificado durante Fase 2; la UI consume `MatchState` y `RoundResolution` únicamente para el prototipo local.
- La UI visible está localizada en ES/EN/PT mediante un provider liviano; español es el default y `jueguito.language` persiste la preferencia en `localStorage`.
- Las 30 cartas y sus elementos ya tienen presentación localizada en ES/EN/PT; inglés conserva nombres canónicos y los IDs internos no cambiaron.
- `cardPresentation.ts` centraliza nombre, elemento, tipo, rareza y efecto visibles, y un test de integridad recorre todo el catálogo en los tres idiomas.
- La suite actual tiene 20 tests: 18 preexistentes del juego y 2 de presentación localizada.
- Las observaciones de cierre son la ausencia de tests automatizados de componentes/visual y la deuda conocida de Next.js/PostCSS, que bloquea producción pública.
- La preparación documental de Fase 3 está completa: vistas pública/privada, canales de room/match/player, contratos API, eventos, snapshots, reconexión, autoridad, logs y tests requeridos.
- Fase 3 no está implementada: no hay backend, realtime, base de datos, salas ni persistencia.
- ADR-012 aprobó Supabase PostgreSQL, Auth anonymous y Realtime, con Route Handlers en Vercel; la decisión está documentada pero no configurada.
- PostgreSQL/snapshots serán la fuente de verdad; Realtime solo transportará Broadcast privado/Presence después de persistir.
- La visión UX futura apunta a un TCG moderno y simple: inspección ampliada de cartas, drag & drop accesible, historial lateral compacto, mobile horizontal prioritario, vertical funcional y una victoria más expresiva.
- Esa visión no está implementada ni forma parte automática de Sprint 1; debe dividirse en tareas revisables y nunca comprometer la privacidad online.
- Deckbuilding personalizado queda como expansión posterior a estabilizar el modo online.
- Filosofía canónica: TCG original, rápido y táctico; pocas reglas con profundidad, UI inequívoca y reveal como clímax de cada ronda.
- ADR-013 reemplaza la dirección futura del modo local compartido: deberá ofrecer perspectiva A/B contra bot simple usando la misma UI y `MatchService` del online.
- ADR-014 separa el resultado autoritativo de su secuencia visual; el cliente anima reveal → efectos → HP → robos sin calcular nada.
- PASS y timeout→PASS son exploraciones no implementadas. Los contratos deben ser extensibles, pero no deben declarar esa regla anticipadamente.
- ADR-015 cambia la prioridad hacia quickplay: guest, cola FIFO y primer rival disponible; salas privadas y Mock intermedio quedan postergados.
- Existe un primer corte de código online con SDK Supabase, migración, Route Handlers, proyecciones, UI de mano propia y resolución server-side.
- El stack local fue levantado y el smoke test pasó con dos guests, RLS directo bloqueado, RPCs, idempotencia, resolución y Broadcast privado.
- Falta QA visual/browser automatizado, carga/concurrencia alta y repetir el flujo en un ambiente remoto controlado.
- Quickplay usa un mazo base de 16 cartas por jugador, con shuffle independiente; el QA local conserva su perfil histórico de 20.
- La UI quickplay fue reconstruida con identidad elemental procedural: tablero oscuro, cartas premium, grietas/glows, timeline y responsive.
- Click abre detalle accesible; drag/drop envía la carta al centro y overlay+botón mantiene fallback touch/teclado.
- El reveal usa fases `prepared → reveal → impact → settled`; HP visual cambia en impacto, siempre desde el resultado server-authoritative.
- Desktop/mobile, modal, drawer y drag/drop se validaron en navegadores headless; falta convertir esa validación en suite browser-level de CI.
- El polish más reciente unifica las zonas en una arena de piedra, refuerza bordes ember/rill, HP centrales, fracturas SVG/CSS, marcos de carta y badges elementales del timeline. Es presentación pura: motor, quickplay, snapshots y privacidad no cambiaron.
- Preparación Cloud: Supabase está vinculado, migrado y con Anonymous Auth verificado. Vercel tiene las tres variables solo en Preview, pero no hay deployment activo porque la CLI sin remoto Git clasificó todos los intentos como Production y se retiraron de inmediato.
- Las únicas variables runtime actuales son `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. El audit crítico de Next.js bloquea promover a producción pública.

## Qué está definido y no debe cambiar sin revisión
- Reglas del duelo 1v1
- Vida inicial, mazo, mano inicial y límite de mano
- Sistema elemental y tabla de ventajas
- Efectos del MVP: Win+1, Guard1, Draw1 y Tie+1
- Lista exacta de 30 cartas del MVP
- Alcance del MVP local: sin login, sin realtime, sin salas, sin torneos

## Qué hacer si se continúa con el desarrollo
1. Mantener la lógica del juego en el motor puro y no moverla a componentes.
2. Mejorar la UI visual sin introducir nuevas reglas.
3. Añadir nuevas funciones solo después de validar el estado actual.
4. Mantener la documentación alineada si cambian reglas o arquitectura.
5. No cambiar reglas de juego ni contratos sin actualizar docs, tests y changelog.
6. Respetar la baseline OWASP y los quality gates antes de merge.
7. Usar la estrategia de ramas y releases definida.
8. No implementar features fuera de alcance ni añadir realtime/ranked/salas antes de estabilizar la base.
9. Reportar siempre la deuda de seguridad conocida en security:audit.
10. Si se modifica algo grande, actualizar este handoff y el changelog.
11. Tratar cualquier contradicción con la filosofía de producto, privacidad o autoridad como bloqueo de diseño: detenerse y proponer alternativas antes de editar.

## Comandos esperados
- npm install
- npm run lint
- npm run typecheck
- npm run test
- npm run build
- npm run docs:check
- npm run security:audit

## Infraestructura añadida
- Workflows de CI, seguridad y docs check en .github/workflows.
- Plantilla de PR en .github/pull_request_template.md.
- Archivo .env.example con variables de entorno placeholder.
- Quality gates base para PRs y releases.

## Riesgos a evitar
- Añadir realtime o matchmaking antes de estabilizar el prototipo local.
- Introducir lógica compleja de efectos que no esté en la especificación del MVP.
- Mezclar persistencia, backend y UI en el mismo flujo antes de cerrar la arquitectura.
- Resolver seguridad con npm audit fix --force sin revisar compatibilidad ni impacto.
- Considerar el proyecto como listo para producción pública mientras persista la deuda de Next.js y PostCSS.
- Reutilizar el estado completo de la UI local como payload online o intentar proteger manos ocultándolas solo con React/CSS.
- Implementar drag & drop como única forma de jugar o diseñar hover sin alternativa equivalente para touch, focus y teclado.
- Confundir animación secuencial con resolución cliente, o permitir que temporizadores del navegador decidan timeout/PASS.
- Mantener dos UIs divergentes para local y online en vez de una vista por jugador sobre `MatchService`.

## Puntos de continuidad recomendados
- Próximo paso: automatización browser-level, auditoría de accesibilidad y QA tablet/mobile horizontal antes de desplegar un ambiente remoto.
- Mantener todos los cálculos y resultados exclusivamente en el motor; los componentes solo presentan su estado.
- Mantener documentada la separación futura entre `PublicMatchView` y `PrivatePlayerView`; no implementarla sin aprobación de la fase online.
- Mantener `stateVersion`, idempotencia y proyecciones filtradas como requisitos obligatorios de cualquier implementación futura.
- Resolver la deuda de Next.js y PostCSS antes de cualquier producción pública.
- Mantener realtime, salas, quickplay, torneos y ranked fuera de alcance hasta aprobación expresa.
- Las ideas de múltiples cartas, apoyos, preparación y combos son exploraciones futuras documentadas, no alcance aprobado.
