# 12. Event Model

## Eventos de partida
- match.started
- round.resolved
- damage.applied
- match.ended
- match.revancha.started

## Payload mínimo de round.resolved
- roundNumber
- cards played
- values of combat
- damage applied
- effect applied
- winner or tie

## Eventos de sala
- room.created
- player.joined
- player.ready
- room.started

## Eventos de torneo
- tournament.created
- tournament.started
- bracket.updated
- tournament.finished

## Relación con la API
Los contratos de API deben emitir los mismos eventos que el modelo de dominio y el motor use para registrar la partida.
