# Decisions Record

## ADR-001: Stack elegido
- Decisión: usar Next.js con App Router, TypeScript y Tailwind CSS para el frontend del MVP.
- Motivo: desarrollo rápido, buen soporte de UI y despliegue simple en Vercel.

## ADR-002: MVP local primero
- Decisión: implementar primero un prototipo local 1v1 sin realtime ni backend.
- Motivo: reducir complejidad y validar el gameplay antes de escalar.

## ADR-003: Server-authoritative futuro
- Decisión: diseñar el motor de juego de forma que pueda migrar a una arquitectura server-authoritative sin reescribir toda la lógica.
- Motivo: evitar trampas y preparar el juego para partidas online.

## ADR-004: Documentación obligatoria por cambio
- Decisión: toda modificación de reglas, arquitectura, eventos o contratos debe actualizar la documentación correspondiente.
- Motivo: evitar drift entre implementación y especificación.

## ADR-005: Realtime gestionado
- Decisión: usar un servicio gestionado de realtime en lugar de un WebSocket propio tradicional para fases futuras.
- Motivo: reducir complejidad operativa y acelerar el lanzamiento.

## ADR-006: Baseline OWASP desde el inicio
- Decisión: adoptar una baseline OWASP desde el inicio del proyecto.
- Motivo: preparar el sistema para cuentas opcionales, ranked, realtime y servicios externos con mejores prácticas de seguridad.

## ADR-007: CI/CD obligatorio antes de features online
- Decisión: exigir CI/CD con lint, typecheck, tests, build y seguridad antes de merge o deploy.
- Motivo: evitar regresiones y mantener calidad en el proyecto desde el inicio.

## ADR-008: Quality gates para PRs
- Decisión: implementar quality gates obligatorios para cualquier cambio relevante.
- Motivo: asegurar consistencia entre reglas, docs, tests y deploy.

## ADR-009: Sin login en el MVP
- Decisión: no incorporar autenticación ni cuentas en la primera fase.
- Motivo: mantener el acceso rápido y simple para probar el juego.

## ADR-010: Separación entre UI local y vistas online por jugador
- Decisión: tratar la UI local como herramienta de testing en una sola máquina y diseñar el futuro modo online con una vista pública del match y una vista privada individual por jugador.
- Motivo: la privacidad de mano no puede depender de ocultar información en React o CSS; el servidor debe impedir que datos privados del rival lleguen al cliente.
- Consecuencia: los futuros endpoints, snapshots y eventos deberán filtrar información server-side y separar canales o payloads públicos de los privados.
- Estado: aceptada como dirección futura; no implementada durante Fase 2.

## ADR-011: Canales separados y snapshots versionados para partidas online
- Decisión: separar lobby, eventos públicos de match e información privada por jugador en `room:{roomId}`, `match:{matchId}` y `player:{playerId}`.
- Decisión: proyectar `PublicMatchView` y `PrivatePlayerView` con el mismo `stateVersion`, usando snapshots para inicio, gaps y reconexión.
- Motivo: impedir fugas de mano/selección, ordenar eventos, tolerar duplicados y recuperar clientes sin exponer el estado interno.
- Consecuencia: toda implementación futura requiere autorización por canal, allowlists de campos, idempotencia y persistencia previa a la publicación de resoluciones.
- Estado: aceptada como diseño base; ADR-012 resuelve proveedor y persistencia con Supabase.

## ADR-012 - Usar Supabase DB, Auth guest y Realtime para MVP online

### Estado
Aceptada

### Contexto
El proyecto necesita evolucionar desde un prototipo local hacia partidas online con salas privadas, selección simultánea, privacidad de manos, snapshots, reconexión, logs y server-authoritative.

Vercel no es adecuado para WebSocket propio tradicional en funciones serverless, por lo que se requiere un proveedor externo de realtime.

### Decisión
Usar Supabase como proveedor principal para Fase 3 online:
- PostgreSQL para persistencia
- Supabase Auth anonymous/guest para sesiones temporales
- Supabase Realtime con Broadcast privado y Presence
- RLS para autorización
- Snapshots versionados en PostgreSQL
- Route Handlers de Next.js/Vercel como capa server-authoritative
- Realtime como transporte de eventos/notificaciones, no como fuente de verdad

### Consecuencias positivas
- Un solo proveedor para DB, auth, RLS y realtime.
- Menor complejidad operativa para MVP.
- Mejor integración con Vercel.
- PostgreSQL permite snapshots, eventos, idempotencia y auditoría.
- Facilita `PublicMatchView` y `PrivatePlayerView`.
- Permite migrar a Ably u otro proveedor en el futuro si ranked exige más garantías.

### Consecuencias negativas
- Requiere RLS bien diseñado.
- Requiere cuidado con canales privados.
- Requiere resolver concurrencia de selección simultánea con `stateVersion`/compare-and-swap.
- Realtime no reemplaza snapshots.
- Para ranked masivo quizá Ably o arquitectura dedicada sean mejores.

### Alternativas consideradas
- Supabase DB + Ably
- Supabase DB + Pusher
- PartyKit + Supabase DB
- WebSocket propio fuera de Vercel

### Riesgos
- Fuga de mano privada por canal equivocado.
- Doble resolución por concurrencia.
- Abuso de guest users.
- Realtime desincronizado respecto de DB.
- Dependencia fuerte de RLS.
- Vulnerabilidades actuales Next.js/PostCSS antes de producción pública.

### Mitigaciones
- Separar `PublicMatchView` y `PrivatePlayerView`.
- No enviar mano rival al canal público.
- Usar `idempotencyKey`.
- Usar restricciones únicas.
- Usar `stateVersion`.
- Persistir antes de emitir realtime.
- Rehidratar desde snapshots.
- Tests negativos de RLS.
- Rate limiting, CAPTCHA/Turnstile y limpieza de guests.
- Service role solo server-side.
- Resolver deuda de seguridad antes de preview público o producción.

### Documentos relacionados
- `docs/05-technical-architecture.md`
- `docs/07-database-design.md`
- `docs/09-realtime-architecture.md`
- `docs/10-server-authoritative-design.md`
- `docs/11-api-contracts.md`
- `docs/12-event-model.md`
- `docs/14-anti-cheat-and-security.md`
- `docs/18-deployment-vercel.md`
