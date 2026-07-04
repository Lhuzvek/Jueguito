# 10. Server Authoritative Design

## Principio
El servidor debe ser la fuente de verdad del estado del juego.

## Reglas del MVP local
- La UI local puede simular la lógica de juego
- La lógica debe estar encapsulada en un motor puro
- En futuras versiones, el servidor validará cada movimiento

## Medidas de control
- Validación de cartas disponibles
- Validación de turnos y rondas
- Rechazo de movimientos inválidos
- Registros de eventos
