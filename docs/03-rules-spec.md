# 03. Rules Specification

## Regla base
- Dos jugadores locales
- 10 HP por jugador
- 20 cartas por mazo
- 4 cartas iniciales
- Máximo 5 cartas en mano

## Robar cartas
- Al inicio se reparten 4 cartas
- Al final de cada ronda, si hay espacio y quedan cartas en el mazo, se roba 1

## Elección de cartas
- La elección es simultánea simulada
- Cada jugador elige una carta de su mano

## Resolución de ronda
1. Calcular valorCombate = poderBase + bonusElemento
2. Comparar ambos valores
3. Determinar ganador, perdedor o empate
4. Calcular daño base
5. Aplicar Win+1 o Tie+1 si corresponde
6. Aplicar Guard1 sobre daño recibido
7. Aplicar daño final
8. Aplicar Draw1
9. Robar carta normal de fin de ronda si corresponde
10. Verificar fin de partida

## Fin de partida
- Gana quien deje al rival con 0 HP o menos

## Revancha
- Se reinicia la partida con el mismo contexto local
