# 05. Technical Architecture

## Stack recomendado
- Next.js con App Router
- TypeScript
- Tailwind CSS
- Vitest para pruebas

## Stack de Fase 3 online
- Next.js en Vercel para frontend y Route Handlers server-authoritative
- Supabase PostgreSQL como fuente de verdad y almacenamiento de snapshots/eventos
- Supabase Auth anonymous para sesiones guest temporales
- Supabase Realtime con Broadcast privado y Presence como transporte
- RLS para autorización de datos y suscripciones
- `stateVersion`, restricciones únicas e `idempotencyKey` para concurrencia

ADR-012 define el stack. El primer corte de quickplay incluye SDK, CLI/config local, migración, Route Handlers, contratos y UI. El flujo fue validado end-to-end en Supabase local; un ambiente remoto todavía requiere configuración y migración propias.

## Flujo implementado de quickplay
- `src/lib/online`: contrato de vistas, mazo de 16 cartas, proyecciones allowlisted y servicio autoritativo.
- `src/app/api/quickplay`: alta/cancelación en cola FIFO.
- `src/app/api/matches/[matchId]`: snapshot combinado público + privado propio.
- `src/app/api/matches/[matchId]/select`: intención idempotente y resolución mediante engine server-side.
- `supabase/migrations`: schema, RLS cerrado, RPCs transaccionales y Broadcast privado.
- La portada usa Auth anonymous y quickplay; `/game` conserva temporalmente el QA local.

## Arquitectura de presentación del duelo
- `GameCard` concentra marco premium, identidad elemental, estados de selección/drag/reveal y dorso reutilizable sin assets externos.
- `CardDetailOverlay` gestiona inspección accesible, cierre exterior/Esc y fallback de selección para touch/teclado.
- `Battlefield` presenta drop zone y fases visuales `prepared`, `reveal`, `impact`, `settled` sin calcular resultados.
- `OnlineDuelBoard` difiere únicamente la presentación de HP hasta `impact`; el snapshot recibido permanece intacto.
- `RoundHistory` funciona como timeline lateral y drawer mobile con detalle por hover/click.
- `ElementalBackdrop` y estilos en `globals.css` generan identidad mediante gradientes, glows y grietas CSS, sin assets ni dependencias de animación.
- `OnlineDuelBoard` agrupa zonas y battlefield en una única arena visual; sus bordes ember/rill, anclajes de HP y ornamentos son semántica de presentación, no estado de juego.
- Las fracturas del campo son SVG inline propio y el resto de texturas/marcos se genera con CSS. No se cargan imágenes externas ni se añade una librería de animación.
- Los badges del historial derivan color y glifo del elemento ya revelado; texto, valores y estructura DOM mantienen la información accesible sin depender del color.

## Arquitectura del MVP
- UI en App Router para landing, ingreso de nicknames y tablero de duelo
- Motor de juego separado en módulos puros bajo src/lib/game
- Datos de cartas y elementos centralizados en src/data
- Componentes de UI sin lógica de negocio compleja

## Estructura propuesta
- app/: páginas y rutas públicas
- components/game/: pantallas y controles del duelo
- lib/game/: motor, reglas, efectos, tipos y utilidades
- data/: catálogo de cartas y elementos
- tests/game/: pruebas unitarias e integración del motor

## Principios de diseño
- Separación entre UI y motor
- Estado simple y determinista
- Reglas del juego en funciones puras
- Preparación para escalado a partidas online sin reescribir el motor
- Las interacciones futuras de inspección, drag & drop y animación serán adaptadores de UI; nunca resolverán reglas ni mutarán estado canónico por su cuenta
- Toda interacción basada en puntero deberá conservar una alternativa accesible para teclado y touch
- La misma UI por perspectiva deberá funcionar contra `InMemoryMatchService`, bot local y futura implementación Supabase sin conocer el transporte
- El bot local enviará intenciones mediante `MatchService`; no llamará al engine desde componentes ni recibirá privilegios de presentación
- Comandos y estados se modelarán como uniones discriminadas extensibles para evaluar una futura intención PASS sin implementarla anticipadamente

## Convención de localización
- Implementación liviana propia bajo `src/lib/i18n`, sin dependencias externas
- `types.ts` define idiomas soportados; `dictionaries.ts` define keys planas tipadas; `useI18n.ts` expone `I18nProvider` y `useI18n`
- `cardPresentation.ts` proyecta nombre, elemento, tipo, rareza y efecto visibles a partir de una `CardDefinition` y un idioma
- Los componentes usan `t('namespace.key', params)` y no hardcodean texto visible para jugadores
- Los IDs y datos canónicos de cartas no se traducen: solo la capa de presentación usa las claves `card.name.*` y `card.element.*`
- El provider usa español por defecto, restaura `jueguito.language` desde `localStorage` y actualiza `<html lang>`
- `LanguageSwitcher` es global y ofrece ES/EN/PT
- `localStorage` guarda únicamente la preferencia de idioma, sin datos sensibles ni estado de partida

## Separación de vistas para el futuro online
- La UI local actual opera sobre el estado completo únicamente como herramienta de QA en una sola máquina
- La UI online no debe recibir ni consumir un `MatchState` completo
- El backend deberá proyectar por separado el estado público de la partida y el estado privado de cada jugador
- Cada respuesta, snapshot o evento se filtrará server-side antes de enviarse al cliente
- Los componentes del cliente solo podrán presentar la vista autorizada recibida; ocultar datos ya enviados no es una frontera de seguridad
- La vista ampliada y el drag & drop solo podrán usar la mano propia incluida en `PrivatePlayerView`; no justifican enviar definiciones o instancias privadas del rival
- Antes del reveal no existirán en modelos cliente campos como `enemyHand`, `enemySelectedCard` o `futureDraw`

Los contratos conceptuales canónicos están en `docs/11-api-contracts.md`:
- `PublicMatchView`: ronda/estado, HP, conteos, cartas reveladas, historial público, conexión y ganador
- `PrivatePlayerView`: mano propia, selección propia, acciones, errores privados y reconexión
- Ambas vistas comparten `matchId`, `roundNumber` y `stateVersion` para sincronización y recuperación

Estos contratos no existen todavía en el código.

## Seguridad OWASP
- La arquitectura debe preservar la separación entre cliente y servidor en fases futuras.
- Las acciones de juego no deben confiar en datos del cliente para decidir el resultado final.
- Se deben documentar headers de seguridad, variables de entorno y políticas de acceso.

## CI/CD y quality gates
- El repositorio debe incluir workflows de CI y seguridad.
- Los PRs deben pasar lint, typecheck, tests y build antes de merge.
- Los cambios de reglas, balance y arquitectura deben actualizar la documentación relevante.

## Separación de ambientes
- Desarrollo local
- Preview en Vercel por PR
- Producción estable desde main

## Restricciones del MVP
- Sin backend propio
- Sin base de datos
- Sin login
- Sin realtime
- Sin persistencia entre sesiones

Estas restricciones describen la implementación actual. La Fase 3 futura tiene stack aprobado, no código ni servicios activos.
