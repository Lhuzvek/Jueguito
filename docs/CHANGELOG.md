# Changelog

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
