# 08. DER

## Entidades principales
- PlayerState: representa a cada jugador y su estado de partida
- MatchState: representa la partida completa
- RoundResolution: representa una ronda resuelta
- CardDefinition: representa la definición base de una carta

## Relaciones conceptuales
- Un MatchState tiene dos PlayerState
- Un MatchState tiene cero o muchas RoundResolution
- Cada RoundResolution referencia exactamente dos cartas jugadas
- Cada CardDefinition puede aparecer en muchas rondas y muchas manos

## Resumen de dominio
- El motor de juego genera MatchState a partir de reglas puras
- La UI consume el MatchState para renderizar tablero, mano e historial
- El historial permite reconstruir el transcurso de la partida

## Observación
El modelo de dominio debe mantenerse estable antes de introducir persistencia, realtime o salas.
