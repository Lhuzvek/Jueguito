# Changelog

## 2026-07-04 - Preparación de deployment Cloud
### Tipo
- deployment
- security
- docs

### Resumen
- Se auditó la configuración real requerida por Quickplay y se distinguieron las tres variables runtime de controles futuros.
- Supabase Cloud quedó vinculado y con la migración quickplay aplicada; el historial local/remoto coincide.
- Vercel detectó Next.js, creó/vinculó el proyecto `jueguito` y recibió las tres variables cifradas únicamente en Preview.
- Se documentaron `supabase login/link/db push`, Anonymous Auth, RLS, Broadcast privado, configuración de Vercel y smoke remoto.
- `.env.local` y `.vercel/` continúan ignorados; no se añadió ningún secreto al repositorio.

### Bloqueos
- Anonymous Auth fue habilitado y verificado con un guest temporal posteriormente eliminado.
- Vercel clasificó los intentos CLI como Production aun sin `--prod`, con target explícito y metadata de rama; se eliminaron y no queda URL activa hasta disponer de integración Git o autorizar un staged production deployment sin alias.
- La vulnerabilidad crítica vigente de Next.js bloquea producción pública; no se aplicó `npm audit fix --force`.

### Impacto funcional
- Ninguno. No se modificaron motor, reglas, UI, APIs, schema ni Quickplay.

## 2026-07-04 - Polish premium de la arena elemental
### Tipo
- style
- ui
- ux
- accessibility
- docs

### Resumen
- Se unificaron rival, campo y jugador en una arena continua de piedra oscura, con borde cálido superior y frío inferior.
- Los HP ganaron presencia como anclajes centrales y los contadores quedaron en jerarquía secundaria.
- El campo incorpora fracturas SVG/CSS originales, mayor profundidad y una zona de drop integrada al círculo central.
- Las cartas recibieron doble marco, glint, energía procedural, estados físicos más claros y reveal reforzado.
- El historial compacto ahora resume los choques con medallones elementales y valores de combate.

### Validación
- Lint y typecheck aprobados.
- Smoke quickplay completo aprobado contra Supabase local con selección y resolución de ronda.
- Sin nuevas dependencias, assets externos ni textos visibles hardcodeados.

### Impacto en reglas y seguridad
- Ninguno. Motor, reglas, quickplay, autoridad server-side y privacidad permanecen intactos.

## 2026-07-04 - Rebuild elemental de la UI del duelo
### Tipo
- feat
- ui
- ux
- accessibility
- docs

### Resumen
- Se reconstruyó el tablero quickplay con superficie oscura procedural, grietas elementales, glows y jerarquía de duelo.
- `GameCard` ahora usa marco premium, identidad por elemento y estados normal, hover, seleccionada, disabled, dragging y revealed.
- Click abre un overlay ampliado con cierre exterior/Esc; overlay y botón conservan fallback accesible.
- Drag & drop hacia el centro envía la intención de carta sin exponer ni permitir cartas rivales.
- El reveal presenta preparación, revelación, impacto/HP y resultado sin recalcular el snapshot del servidor.
- El historial es un timeline lateral con detalles y drawer mobile; victoria/derrota reciben VFX CSS propios.
- Todos los textos nuevos están localizados en ES/EN/PT y `prefers-reduced-motion` sigue respetado.

### Validación
- Quickplay local completo continuó pasando con dos guests.
- Se validaron desktop, mobile, modal/Esc, drawer e interacción drag/drop en Chromium headless.

### Impacto en reglas y seguridad
- Ninguno. Motor, daño, efectos, privacidad y autoridad server-side permanecen intactos.

## 2026-07-04 - Primer flujo online de quickplay
### Tipo
- feat
- online
- database
- security
- docs

### Resumen
- La portada inicia sesión guest, encola al jugador y lo empareja FIFO con el primer rival disponible.
- Se añadieron vistas pública/privada, mazo base de 16 cartas, shuffle independiente y UI que solo recibe la mano propia.
- Route Handlers autentican intenciones, PostgreSQL guarda selecciones privadas y un lease evita doble resolución.
- El engine se ejecuta server-side; snapshot/evento se persisten antes del Broadcast privado.
- Realtime invalida estado y el cliente rehidrata por API, con polling de cola como respaldo.

### Infraestructura
- Se agregaron SDK/CLI oficiales de Supabase, configuración local y la migración `202607040001_quickplay.sql`.
- No se agregaron secretos ni se configuró un proyecto Supabase real.

### Estado
- Migración aplicada y flujo validado en Supabase local con dos sesiones guest reales.
- El smoke reproducible cubre RLS, viewer ajeno, carta inválida, idempotencia, resolución y Broadcast privado.
- Falta QA browser-level, carga/concurrencia alta y ambiente remoto antes de preview público.
- Timer, PASS, salas privadas, ranked, chat, deckbuilder, replay y spectator permanecen fuera de alcance.

## 2026-07-04 - Filosofía canónica de producto y duelo
### Tipo
- docs
- product
- architecture
- ux
- security

### Resumen
- Se fijó la identidad del juego como TCG original, rápido, táctico y simple de aprender, con reveal como clímax de cada ronda.
- ADR-013 dirige el modo local futuro hacia una perspectiva A/B contra bot simple usando la misma UI y `MatchService` del online.
- ADR-014 separa estrictamente resultado autoritativo y secuencia visual de reveal, efectos, HP y robos.
- Se documentó que el cliente nunca contiene mano, selección pendiente ni robo futuro del rival antes del reveal.
- Timer y PASS quedan como exploraciones: la arquitectura será extensible, pero no se implementó ni aprobó ninguna regla nueva.
- Se reforzó el diseño simultáneo para desktop, tablet y celular, además de accesibilidad para interacciones físicas.

### Implementación
- Solo documentación. No se modificaron código, motor, UI, reglas, contratos ejecutables ni dependencias.

### Impacto futuro
- Las tareas deberán detenerse y plantear alternativas si contradicen producto, privacidad o autoridad server-side.

## 2026-07-03 - Dirección UX de largo plazo
### Tipo
- docs
- product
- ux
- security

### Resumen
- Se registró como guía futura una experiencia de TCG moderna, simple y legible para PC y celular.
- Se documentaron inspección ampliada de cartas, drag & drop con alternativa accesible, historial lateral compacto, mobile horizontal prioritario y vertical funcional.
- Se añadieron objetivos futuros de feedback de efectos, victoria con animaciones/VFX y creación de mazos personalizados.
- Se reafirmó que la mano rival nunca llega al cliente y que la carta rival solo se revela después de ambas selecciones.

### Implementación
- Solo documentación. No se modificaron motor, UI, reglas, contratos, dependencias ni servicios online.

### Alcance
- Es dirección de producto para tareas futuras; no autoriza implementar todas las mejoras juntas ni altera el orden de Fase 3.

## 2026-07-03 - Localización completa del catálogo
### Tipo
- fix
- i18n
- test
- docs

### Resumen
- Se localizaron visualmente los nombres de las 30 cartas y los seis elementos en ES/EN/PT.
- Inglés conserva los nombres canónicos; español y portugués ofrecen nombres traducidos.
- IDs, catálogo, motor y reglas permanecen sin cambios.
- La presentación visible de nombre, elemento, tipo, rareza y efecto quedó centralizada en `cardPresentation.ts`.
- Un test de integridad recorre todas las cartas en los tres idiomas para impedir traducciones faltantes.

### Próxima etapa
- Sprint 1 definirá contratos online compartidos sin implementación; Mock, lobby y Supabase quedan para commits posteriores.

### Impacto en reglas
No.

## 2026-07-03 - Localización ES/EN/PT
### Tipo
- feat
- ui
- docs

### Resumen
- Se añadió un sistema liviano de i18n sin dependencias externas.
- Español es el idioma por defecto y el selector global permite cambiar a inglés o portugués.
- La preferencia se guarda en `localStorage` bajo `jueguito.language` y actualiza el idioma del documento.
- Landing, nombres, tablero, manos, pilas, historial, resultados, botones y estados visibles usan keys tipadas.
- Tipos, rarezas y explicaciones de Win+1, Guard1, Draw1 y Tie+1 están traducidos; nombres de cartas y elementos se conservan.

### Convención
- Todo texto nuevo para jugadores debe agregarse a los diccionarios ES/EN/PT y consumirse con `t(...)`.

### Impacto en reglas
No. El motor y el comportamiento del duelo no cambiaron.

### Seguridad
- `localStorage` contiene solo la preferencia de idioma, no secretos ni estado de partida.

## 2026-07-03 - Selección de Supabase para MVP online
### Tipo
- docs
- architecture
- security

### Resumen
- ADR-012 aprueba Supabase PostgreSQL, Auth anonymous y Realtime para Fase 3.
- Next.js/Vercel Route Handlers serán la capa server-authoritative.
- PostgreSQL, eventos persistidos y snapshots versionados serán la fuente de verdad.
- Supabase Broadcast privado y Presence transportarán notificaciones posteriores a la persistencia.
- Se documentaron entidades candidatas, DER, RLS, constraints, idempotencia, deploy, CI y quality gates.
- Se añadió `.env.example` con placeholders públicos y privados, sin credenciales reales.

### Implementación
- Solo documentación y placeholders. No se configuró Supabase, no se crearon schema/migraciones, no se agregaron dependencias ni servicios realtime.

### Impacto en reglas
No.

### Seguridad
- Service role y DB URL quedan restringidas al servidor.
- Se prohíbe Postgres Changes sobre tablas privadas completas.
- Continúa el bloqueo de producción pública por la deuda conocida de Next.js/PostCSS.

## 2026-07-03 - Preparación de arquitectura online Fase 3
### Tipo
- docs
- architecture
- security

### Resumen
- Se completó la preparación documental de Fase 3 sin implementar código online.
- Se definieron `PublicMatchView` y `PrivatePlayerView` con `stateVersion` compartida.
- Se diseñaron el flujo futuro de sala privada, selección simultánea, reveal, resolución, snapshots y reconexión.
- Se separaron canales y eventos de lobby, match público y jugador privado.
- Se documentaron contratos API de intención, errores privados, idempotencia y recuperación por snapshot.
- Se ampliaron logging, observabilidad, anti-cheat y gates de tests necesarios antes de implementar.
- ADR-011 registra canales separados y snapshots versionados como requisitos futuros.

### Implementación
- Solo documentación. No se agregó backend, realtime, base de datos, salas, quickplay, torneos ni ranked.

### Impacto en reglas
No. El servidor futuro deberá ejecutar el motor ya validado sin cambiar gameplay.

### Seguridad
- La deuda conocida de Next.js/PostCSS continúa pendiente y bloquea producción pública.

## 2026-07-03 - Cierre formal de Fase 2 UI local
### Tipo
- docs
- audit

### Resumen
- Se cerró formalmente la Fase 2 UI local con observaciones.
- Fase 1 permanece cerrada con 18 tests totales y 15 tests del engine.
- La UI local de QA incluye tablero compacto, rival arriba, jugador abajo, manos visibles, preparación boca abajo, revelación, historial y victoria/revancha.
- El motor no fue modificado durante Fase 2 y los checks funcionales continúan pasando.
- Fase 3 queda como próxima preparación recomendada, pero no fue iniciada ni implementada.

### Observaciones
- No hay todavía tests automatizados DOM/visuales para la UI React.
- La UI local muestra ambas manos únicamente por ser una herramienta de testing en una máquina.
- La futura experiencia online deberá usar vistas privadas por jugador y nunca enviar la mano rival.
- La deuda conocida de Next.js/PostCSS continúa bloqueando producción pública.

### Impacto en reglas
No.

## 2026-07-03 - Compactación del battlefield local
### Tipo
- style
- ui
- docs

### Resumen
- Se redujeron las alturas y anchos de cartas, zonas de jugador y campo central para mejorar el uso en desktop.
- Las manos mantienen scroll horizontal y ocupan menos altura.
- El historial ahora es plegable y solo usa columna lateral en pantallas muy anchas; en el resto fluye debajo del tablero.
- Se amplió el ancho máximo útil de la mesa y se redujo overflow innecesario en mobile.

### Impacto en reglas
No. Es un ajuste exclusivamente visual del modo local de QA.

## 2026-07-03 - Tablero local con preparación y revelación
### Tipo
- feat
- ui
- docs

### Resumen
- Se reorganizó la mesa local con rival arriba, campo central y jugador local abajo.
- Se añadieron cartas verticales reutilizables, pilas visuales de mazo/descarte y manos horizontales responsive.
- Las selecciones se representan como cartas preparadas boca abajo y se revelan juntas al resolver la ronda.
- El centro muestra el cálculo entregado por el motor: poder, bonus, valor, efecto y daño.
- Se incorporaron animaciones ligeras de preparación/revelación y soporte para movimiento reducido.
- Se documentaron 2–3 cartas simultáneas, apoyos, preparación y combos únicamente como exploraciones futuras.

### Impacto en reglas
No. Se mantiene una carta por jugador y toda resolución continúa en el motor puro.

### Seguridad y privacidad
El ocultamiento visual solo simula el flujo en QA local. La privacidad online futura continúa dependiendo de vistas filtradas server-side.

## 2026-07-03 - Separación entre UI local y vistas online
### Tipo
- docs
- architecture
- security

### Resumen
- Se aclaró que la UI local de Fase 2 es una herramienta de testing y QA en una sola máquina, no la experiencia online final.
- Se definió conceptualmente la separación futura entre `PublicMatchView` y `PrivatePlayerView`.
- Se documentaron eventos, canales y snapshots públicos del match y privados por jugador.
- Se estableció que manos y selecciones pendientes deben filtrarse server-side y nunca enviarse al cliente rival.
- Se reforzaron las reglas anti-cheat y de logging para evitar fugas de información antes de la revelación.

### Decisión
- ADR-010 registra la separación obligatoria entre el prototipo local con estado completo y las futuras vistas online autorizadas por jugador.

### Implementación
- Solo documentación. No se añadió realtime, backend, persistencia, autenticación ni código online.

### Impacto en reglas
No.

## 2026-07-03 - Inicio de Fase 2 UI local
### Tipo
- feat
- ui
- docs

### Resumen
- Se renovó el tablero local con jerarquía visual responsive y estado claro de ronda.
- Las manos muestran elemento, rareza, poder, efecto y selección activa de cada carta.
- Se añadieron indicadores visuales de HP, mazo, mano, descarte y preparación por jugador.
- El resultado muestra poder base, bonus elemental, valor de combate, efecto aplicado y daño recibido.
- Se mejoraron el historial, la pantalla de victoria, la revancha y el feedback al avanzar de ronda.
- Los componentes consumen resultados del motor sin duplicar ni modificar sus reglas.

### Impacto en reglas
No.

### Tests
No se añadieron tests de componentes porque el proyecto no dispone todavía de entorno DOM ni librería de testing React. Se conserva la suite pura del motor y se valida la UI con lint, typecheck y build.

### Seguridad
Sin cambios en dependencias. Se mantiene la deuda conocida de Next.js y PostCSS.

## 2026-07-03 - Cobertura de victoria del jugador A
### Tipo
- test
- docs

### Resumen
- Se añadió una regresión explícita donde el jugador A gana mediante resolveRound.
- El test verifica ganador, fin de partida, HP final, historial, valores de combate y daño exacto.
- La cobertura de victoria queda simétrica para ambos jugadores.

### Impacto en reglas
No.

## 2026-07-03 - Cierre formal de Fase 1
### Tipo
- docs
- audit

### Resumen
- Se auditó y cerró formalmente la Fase 1 del motor local puro con observaciones.
- Lint, typecheck, 18 tests, build y docs:check pasan.
- Se verificó la implementación de reglas, descartes, robos, límites, validaciones, revancha, historial y ambas direcciones de victoria.
- Fase 2 UI local queda como próximo paso, sin cambios de reglas.

### Observaciones
- security:audit continúa fallando por 1 vulnerabilidad crítica en Next.js y 1 moderada en PostCSS; producción pública permanece bloqueada.

### Impacto en reglas
No.

## 2026-07-03 - Cobertura restante del engine
### Tipo
- fix
- test
- docs

### Resumen
- El engine ahora rechaza cartas existentes que no estén en la mano del jugador, además de cartas inexistentes.
- Los tests del engine usan estados de mano deterministas para validar selecciones reales.
- Se cubrieron Tie+1 simultáneo, victoria del jugador B y rondas consecutivas con mazos cortos.

### Impacto en reglas
No. Se reforzó la regla existente que limita la selección a cartas de la mano.

### Seguridad
Sin cambios en dependencias o controles de seguridad. Se mantiene la deuda conocida de Next.js y PostCSS.

## 2026-07-03 - Corrección del robo de fin de ronda
### Tipo
- fix
- test
- docs

### Resumen
- Se corrigió el motor para retirar y descartar las cartas jugadas antes de resolver robos.
- Draw1 ahora se aplica como robo extra y luego cada jugador realiza su robo normal de fin de ronda.
- Todos los robos respetan el límite de 5 cartas y el mazo disponible.
- Se añadieron regresiones para robo normal, Draw1, mano llena, mazo vacío, descarte, historial y daño.

### Impacto en reglas
Sí. La implementación quedó alineada con la regla canónica ya definida para el fin de ronda.

### Seguridad
Sin cambios en dependencias o controles de seguridad. Se mantiene la deuda conocida de Next.js y PostCSS.

## 2026-07-03
- Se incorporó la infraestructura base de CI/CD con workflows para CI, seguridad y checks de documentación.
- Se añadieron scripts de lint, typecheck, audit, docs check y formato para preparar quality gates.
- Se definió la visión general del proyecto y el alcance del MVP local.
- Se cerró la especificación de reglas del duelo 1v1 y del sistema elemental.
- Se documentó la lista exacta de 30 cartas del MVP.
- Se estableció la arquitectura inicial basada en Next.js, TypeScript y Tailwind.
- Se registró el modelo de dominio, la estructura de eventos, los contratos futuros y la estrategia de testing.
- Se documentó la separación entre MVP local y futuras fases de realtime, salas, matchmaking y torneos.
- Se creó la baseline OWASP y la documentación de CI/CD, quality gates y branching strategy.
- Se reforzaron las pruebas del engine para cubrir daño, guard, draw, historial y fin de partida con expectativas concretas.
- Se inicializó Git y se añadió un .gitignore profesional para Next.js/Node.
- Se documentó la deuda de seguridad actual detectada por npm audit: 1 vulnerabilidad crítica en Next.js y 1 moderada en PostCSS.

## 2026-07-03 - Handoff para Codex y commit base
### Tipo
- docs
- chore

### Resumen
Se preparó el traspaso del proyecto para continuar con otra IA. Se creó el primer commit base documentado y se agregó HANDOFF_FOR_CODEX.md.

### Archivos modificados
- HANDOFF_FOR_CODEX.md
- docs/20-ai-handoff.md
- docs/CHANGELOG.md

### Impacto en reglas
No.

### Impacto en datos
No.

### Impacto en API/eventos
No.

### Impacto en tests
No.

### Seguridad
Se mantiene deuda conocida: vulnerabilidades en Next.js y PostCSS. No se aplicó npm audit fix --force.
