# Gameplay Flow Diagram

Flujo típico de una acción de gameplay (ejemplo: mover/castear), mostrando validación autoritativa del servidor.

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant WS as WS handler
  participant World as world/* + runtime*
  participant Other as Otros clientes

  FE->>WS: move.intent / spell.cast / melee.intent
  WS->>WS: valida fase (in_game) y payload
  WS->>World: valida reglas (cd, mana, rango, colisión, secuencia)

  alt Acción válida
    World-->>WS: estado actualizado
    WS-->>FE: state.position / state.mana / combat.hit / spell.effect
    WS-->>Other: broadcast de estado relevante
  else Acción inválida
    WS-->>FE: error.generic o corrección (state.position reason=CORRECTION)
  end
```

## HTTP vs WS en gameplay

- **HTTP**: auth y gestión de personajes (datos persistentes, baja frecuencia).
- **WS**: intención y sincronización de combate/movimiento en tiempo real (alta frecuencia).

## Estructura para draw.io (rápida)

- **Nodos**
  - Frontend input loop
  - WS handler
  - Validación de gameplay (`world/*`, `runtime*`)
  - Cliente emisor
  - Clientes observadores
- **Aristas**
  - input -> WS message
  - WS -> validate/apply
  - WS -> emitter sync
  - WS -> observers broadcast
  - invalid -> error/correction

## Notas / límites del diagrama

- Resume varios tipos de acción en un solo flujo.
- No muestra cada mensaje de protocolo ni todos los submódulos `world/*`.
