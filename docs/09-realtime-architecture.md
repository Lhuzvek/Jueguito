# 09. Realtime Architecture

## Estado del MVP
No se implementa realtime todavía.

## Diseño futuro propuesto
- Canales por sala o partida
- Eventos para join, ready, round.resolved y match.finished
- Sincronización de estado entre clientes mediante snapshots y eventos incrementales
- Reconexión y presencia con heartbeat simple

## Recomendación técnica
Usar un servicio gestionado de realtime en vez de un WebSocket propio. Esto reduce complejidad operativa y facilita escalado.

## Flujo futuro esperado
1. El cliente se conecta a un canal de partida
2. El servidor publica el estado inicial
3. Cada acción del jugador genera un evento
4. El servidor valida y publica el siguiente estado
5. Los clientes aplican los cambios de forma incremental
