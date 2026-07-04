# 11. API Contracts

## Estado
Contratos TypeScript y Route Handlers mínimos implementados. La validación usa checks explícitos; schemas declarativos quedan como deuda antes de ampliar la API.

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

## Endpoints implementados
- `POST /api/quickplay` `{ nickname }`: encola o devuelve `{ status, matchId }`.
- `DELETE /api/quickplay`: abandona la espera.
- `GET /api/matches/:matchId`: devuelve en un solo envelope la vista pública y únicamente la privada del solicitante.
- `POST /api/matches/:matchId/select`: acepta `SelectCardIntent` y devuelve snapshot actualizado.

## Intención de selección

```ts
type SelectCardIntent = {
  cardId: string;
  expectedStateVersion: number;
  idempotencyKey: string;
};
```

El `playerId` se obtiene de la sesión autorizada y no se confía en uno enviado por el body.

## Respuesta de selección
- Éxito: snapshot allowlisted actualizado; si fue la segunda selección, la respuesta ya deriva del engine y snapshot persistido.
- Error: código privado estable como `CARD_NOT_IN_HAND`, `ROUND_NOT_ACCEPTING_SELECTION`, `MATCH_ACCESS_DENIED` o `STALE_STATE`.
- Nunca incluye selección, mano o error privado del rival.

## Autorización
Todos los endpoints exigen Bearer JWT de Supabase Auth y derivan `playerId` con `auth.getUser(token)`. La service role se usa solo dentro del runtime server-side.
