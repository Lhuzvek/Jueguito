# 02. Game Design Document

## Concepto
Un duelo elemental por rondas donde cada jugador elige una carta, se comparan los valores de combate y se resuelven efectos post-resolución.

## Loop principal
1. Ambos jugadores eligen una carta.
2. Se comparan los valores de combate.
3. Se aplica daño.
4. Las cartas jugadas pasan al descarte.
5. Se resuelven efectos, incluido el robo extra de Draw1.
6. Cada jugador realiza el robo normal de fin de ronda si tiene espacio y mazo.
7. Se repite hasta que uno quede sin vida.

## Experiencia de juego
- Partida corta
- Reglas legibles
- Pocas decisiones por ronda
- Profundidad a través de elementos y efectos

## MVP de UX
- Pantalla de inicio
- Ingreso de nickname
- Tablero de duelo
- Mano visible
- Historial de rondas
- Resultado y revancha
