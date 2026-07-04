# 11. API Contracts

## Estado actual
No hay backend ni API en el MVP local.

## Contratos futuros sugeridos
- POST /api/matches: crea una partida local o remota
- POST /api/matches/:id/actions: envía una selección de carta
- GET /api/matches/:id: devuelve el estado actual de la partida
- POST /api/rooms: crea una sala privada
- POST /api/tournaments: crea un torneo

## Diseño recomendado
- JSON simple
- Estructura estable para eventos
- Respuestas tipadas

## Payload mínimo de partida
```json
{
  "matchId": "string",
  "players": ["playerA", "playerB"],
  "roundNumber": 1,
  "history": []
}
```

## Evento esperado al resolver una ronda
```json
{
  "type": "round.resolved",
  "payload": {
    "roundNumber": 1,
    "result": "playerA",
    "damageToPlayerA": 0,
    "damageToPlayerB": 2
  }
}
```