# 05. Technical Architecture

## Stack recomendado
- Next.js con App Router
- TypeScript
- Tailwind CSS
- Vitest para pruebas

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
