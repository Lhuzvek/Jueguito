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

## Separación de vistas para el futuro online
- La UI local actual opera sobre el estado completo únicamente como herramienta de QA en una sola máquina
- La UI online no debe recibir ni consumir un `MatchState` completo
- El backend deberá proyectar por separado el estado público de la partida y el estado privado de cada jugador
- Cada respuesta, snapshot o evento se filtrará server-side antes de enviarse al cliente
- Los componentes del cliente solo podrán presentar la vista autorizada recibida; ocultar datos ya enviados no es una frontera de seguridad

Dirección conceptual, todavía no implementada:

```ts
type PublicMatchView = {
  matchId: string;
  roundNumber: number;
  players: {
    playerId: string;
    nickname: string;
    hp: number;
    handCount: number;
    deckCount: number;
    discardCount: number;
  }[];
  history: PublicRoundHistory[];
};

type PrivatePlayerView = {
  playerId: string;
  hand: CardInstance[];
  deckCount: number;
  availableActions: PlayerAction[];
};
```

`PublicRoundHistory`, `CardInstance` y `PlayerAction` son contratos futuros y no existen todavía en el código.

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
