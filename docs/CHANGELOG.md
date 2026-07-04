# Changelog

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
