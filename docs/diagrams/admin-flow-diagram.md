# Admin Flow Diagram

Cómo viajan y se validan las acciones admin según la implementación actual.

```mermaid
sequenceDiagram
  participant Admin as Cuenta admin (frontend)
  participant FE as Admin UI (apps/web)
  participant WS as ws/handler.ts
  participant Runtime as runtimeBalance/runtimeClasses/runtimeSpells
  participant World as world/vitalsSync + spellCatalogSync
  participant Clients as Clientes in_game

  Admin->>FE: Cambia balance / clases / spells
  FE->>WS: admin.*.request
  WS->>WS: valida state.accountRole == admin

  alt Permitido
    WS->>Runtime: aplica operación runtime
    Runtime-->>WS: resultado ok/error
    WS->>World: sync reclamp/loadout/catalog (si aplica)
    WS-->>FE: admin.*.response
    WS-->>Clients: spell.catalog.sync / state sync (si aplica)
    WS-->>Admin: admin.debug.log
  else No admin
    WS-->>FE: error.generic code=ADMIN_ONLY
  end
```

## Estructura para draw.io (rápida)

- **Nodos**
  - Cuenta admin
  - Frontend admin panel
  - WS handler
  - Runtime modules (`runtimeBalance`, `runtimeClasses`, `runtimeSpells`)
  - Sync modules (`vitalsSync`, `spellCatalogSync`)
  - Clientes conectados
- **Aristas**
  - panel -> WS request
  - WS -> role check
  - WS -> runtime mutation
  - runtime -> WS response
  - WS -> sync/broadcast

## Notas / límites del diagrama

- El runtime admin es en memoria (no persistente tras restart).
- `admin.debug.log` no es auditoría persistente, solo stream en vivo para admins.
