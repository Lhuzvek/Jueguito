# 03. Rules Specification

## Regla base
- Dos jugadores
- 10 HP por jugador
- Prototipo local de QA: 20 cartas por mazo
- Quickplay online: mazo base fijo de 16 cartas, idéntico en composición y mezclado por separado para cada jugador
- 4 cartas iniciales
- Máximo 5 cartas en mano

## Robar cartas
- Al inicio se reparten 4 cartas
- La carta jugada sale de la mano y pasa al descarte antes de cualquier robo
- Draw1 permite robar 1 carta extra si hay espacio y quedan cartas en el mazo
- Al final de cada ronda, cada jugador roba 1 carta normal si tiene menos de 5 cartas y quedan cartas en el mazo
- Cada robo respeta de forma independiente el límite de 5 cartas; con mano llena o mazo vacío no se roba

## Elección de cartas
- La elección es simultánea; en quickplay cada selección permanece privada hasta que ambas existen
- Cada jugador elige una carta de su mano
- El servidor valida propiedad y resuelve la ronda; el cliente solo envía la intención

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
