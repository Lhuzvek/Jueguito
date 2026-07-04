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
