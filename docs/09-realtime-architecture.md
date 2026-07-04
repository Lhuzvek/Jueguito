# 09. Realtime Architecture

## Estado del MVP
No se implementa realtime todavía.

## Diseño futuro propuesto
- Canales públicos por partida y canales o payloads privados por jugador
- Eventos para join, ready, round.resolved y match.finished
- Sincronización mediante snapshots públicos, snapshots privados por jugador y eventos incrementales filtrados
- Reconexión y presencia con heartbeat simple

## Separación de canales y eventos
Ejemplo conceptual, todavía no implementado:

```text
match:{matchId} -> eventos públicos de partida
player:{playerId} -> mano privada y acciones disponibles
```

- Los eventos públicos pueden incluir HP, conteos de cartas, ronda, cartas ya reveladas, daño e historial resuelto
- Los eventos privados pueden incluir la mano propia, confirmación privada de selección y acciones disponibles
- Nunca se debe emitir la mano o selección pendiente de un jugador al canal público de la partida
- Si el proveedor no ofrece canales privados adecuados, el servidor debe generar payloads individualizados y autorizados por conexión
- La reconexión debe reconstruir dos vistas: snapshot público del match y snapshot privado del jugador autenticado

## Recomendación técnica
Usar un servicio gestionado de realtime en vez de un WebSocket propio. Esto reduce complejidad operativa y facilita escalado.

## Flujo futuro esperado
1. El cliente se identifica y el servidor valida su pertenencia a la partida
2. El cliente recibe el snapshot público y su snapshot privado, nunca el del rival
3. La intención de jugar una carta viaja por un canal autorizado al servidor
4. El servidor valida propiedad de la carta, estado y ronda sin revelar la selección pendiente
5. Cuando ambas selecciones están listas, el servidor resuelve la ronda
6. El servidor publica la revelación y el resultado como evento público, y actualiza cada vista privada por separado
