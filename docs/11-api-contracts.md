# 11. API Contracts

## Estado
Contratos conceptuales para Route Handlers server-authoritative en Vercel. No hay endpoints ni schemas implementados.

## Principios
- JSON tipado y validado server-side.
- El cliente envía intenciones, no mutaciones de estado ni resultados.
- Toda lectura devuelve una proyección autorizada, nunca el estado interno completo.
- Errores públicos no filtran existencia de salas, jugadores, cartas privadas ni selecciones rivales.
- Route Handlers usan la sesión Supabase Auth para derivar `playerId`; la service role no llega al cliente.

## Vistas de lectura futuras

```ts
type RoundState =
  | 'waiting_for_players'
  | 'waiting_for_selections'
  | 'ready_to_resolve'
  | 'resolved'
  | 'finished';

type PublicMatchView = {
  matchId: string;
  stateVersion: number;
  roundNumber: number;
  roundState: RoundState;
  players: {
    playerId: string;
    nickname: string;
    hp: number;
    handCount: number;
    deckCount: number;
    discardCount: number;
    connected: boolean;
  }[];
  revealedCards: PublicRevealedCard[];
  history: PublicRoundHistory[];
  winner: { playerId: string; nickname: string } | null;
};

type PrivatePlayerView = {
  matchId: string;
  stateVersion: number;
  roundNumber: number;
  playerId: string;
  hand: CardInstance[];
  deckCount: number;
  selectedCard: { cardInstanceId: string } | null;
  availableActions: PlayerAction[];
  privateErrors: PrivateActionError[];
  reconnection: {
    status: 'connected' | 'reconnecting' | 'restored';
    lastAcknowledgedVersion: number;
  };
};
```

`PublicRevealedCard`, `PublicRoundHistory`, `CardInstance`, `PlayerAction` y `PrivateActionError` deberán definirse como schemas antes de implementar.

## Endpoints futuros mínimos
- `POST /api/rooms`: crear sala privada.
- `POST /api/rooms/:roomId/join`: unirse con credencial/invitación.
- `POST /api/rooms/:roomId/ready`: confirmar readiness.
- `GET /api/matches/:matchId/view`: obtener `PublicMatchView` autorizada.
- `GET /api/matches/:matchId/private-view`: obtener `PrivatePlayerView` propia.
- `POST /api/matches/:matchId/selections`: enviar intención de carta.
- `POST /api/matches/:matchId/rematch`: solicitar revancha.

## Intención de selección

```ts
type SelectCardIntent = {
  roundNumber: number;
  cardInstanceId: string;
  idempotencyKey: string;
};
```

El `playerId` se obtiene de la sesión autorizada y no se confía en uno enviado por el body.

## Respuesta de selección
- Éxito: acknowledgement privado con `accepted`, `roundNumber`, `stateVersion` e `idempotencyKey`.
- Error: código privado estable como `CARD_NOT_IN_HAND`, `ROUND_NOT_ACCEPTING_SELECTION`, `MATCH_ACCESS_DENIED` o `STALE_STATE`.
- Nunca incluye selección, mano o error privado del rival.

## Flujo de lectura inicial y reconexión
1. Obtener `PublicMatchView`.
2. Obtener `PrivatePlayerView` propia.
3. Verificar que ambas comparten `matchId`, `roundNumber` y `stateVersion`.
4. Suscribirse a canales autorizados.
5. Repetir snapshots si hay gap de versión.
