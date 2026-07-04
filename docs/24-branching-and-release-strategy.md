# 24. Branching and Release Strategy

## Ramas
- main
- develop
- feature/*
- fix/*
- docs/*
- chore/*
- release/*

## Commits
Convención recomendada:
- feat:
- fix:
- docs:
- refactor:
- test:
- chore:
- balance:
- security:
- ci:

## Pull Requests
Template recomendado:
- qué cambia
- por qué
- screenshots si aplica
- tests
- docs actualizadas
- riesgos
- checklist OWASP si aplica

## Versionado
Proponer SemVer:
- MAJOR: cambios incompatibles
- MINOR: features
- PATCH: fixes
- BALANCE PATCH: cambios de cartas o reglas menores, documentados

## Releases
- v0.1.0 motor local
- v0.2.0 UI local
- v0.3.0 salas privadas
- v0.4.0 realtime
- v0.5.0 quickplay
- v0.6.0 torneos
- v1.0.0 primera versión pública estable

## Balance patches
Documentar:
- numeración
- qué cartas cambian
- motivo
- impacto esperado
- métricas observadas
- rollback posible
