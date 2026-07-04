# 06. Domain Model

## Entidades principales
- PlayerState: nombre, HP, mazo, mano, descarte
- MatchState: ronda actual, jugadores, historial, resultado y estado final
- RoundResolution: ronda, cartas jugadas, valores de combate, daño, efecto y resultado
- CardDefinition: identificador, nombre, elemento, tipo, poder, efecto y rareza

## Relaciones
- Un MatchState contiene exactamente dos PlayerState
- Un MatchState contiene una lista de RoundResolution
- Cada RoundResolution referencia dos cartas jugadas y un resultado de ronda

## Atributos clave
- El estado del juego debe ser determinista y puramente calculable
- El motor debe poder reconstruir el estado completo desde el historial
- El estado UI debe ser una vista del estado del motor

## Alcance del MVP
- Sin persistencia de usuarios
- Sin base de datos
- Sin sesiones remotas
- Sin mazos editables
