# 10. Server Authoritative Design

## Principio
El servidor debe ser la fuente de verdad del estado del juego.

## Reglas del MVP local
- La UI local puede simular la lógica de juego
- La lógica debe estar encapsulada en un motor puro
- En futuras versiones, el servidor validará cada movimiento
- El acceso del prototipo local al estado completo se acepta solo para testing manual en una máquina y no define el contrato online

## Autoridad y privacidad futuras
- El servidor mantendrá el estado completo y será el único responsable de resolver rondas, daño, efectos y victoria
- El cliente enviará intenciones de acción, no resultados calculados
- Antes de aceptar una selección, el servidor comprobará que la carta existe, pertenece a la mano del jugador y puede jugarse en la ronda actual
- La selección permanecerá privada hasta que la ronda sea resuelta por el servidor
- El servidor derivará una vista pública común y una vista privada distinta para cada jugador
- El historial público solo incluirá rondas ya resueltas e información que haya sido revelada

## Contratos conceptuales de lectura
- `PublicMatchView`: estado compartido, HP, conteos y rondas resueltas
- `PrivatePlayerView`: mano propia y acciones disponibles para el jugador autorizado
- Ningún endpoint, snapshot o evento deberá serializar el estado completo del match hacia un cliente
- Estos contratos son una dirección arquitectónica; no se implementan durante la Fase 2 local

## Medidas de control
- Validación de cartas disponibles
- Validación de turnos y rondas
- Rechazo de movimientos inválidos
- Registros de eventos
