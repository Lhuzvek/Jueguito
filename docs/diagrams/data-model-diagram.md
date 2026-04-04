# Data Model Diagram

Modelo persistente real usado hoy en SQLite para cuentas y personajes.

```mermaid
erDiagram
  ACCOUNTS ||--o{ CHARACTERS : owns

  ACCOUNTS {
    TEXT id PK
    TEXT username UNIQUE
    TEXT password_hash
    TEXT role "player|admin"
    TEXT created_at
  }

  CHARACTERS {
    TEXT id PK
    TEXT account_id FK
    TEXT name UNIQUE
    TEXT class_id
    INTEGER hp
    INTEGER max_hp
    INTEGER mana
    INTEGER max_mana
    TEXT equipped_spell_slots "JSON"
    TEXT created_at
  }
```

## Estructura para draw.io (rápida)

- **Entidad `accounts`**
  - PK: `id`
  - UNIQUE: `username`
  - campos: `password_hash`, `role`, `created_at`
- **Entidad `characters`**
  - PK: `id`
  - FK: `account_id -> accounts.id`
  - UNIQUE: `name`
  - campos: `class_id`, vitals, `equipped_spell_slots`, `created_at`
- **Relación**
  - 1 cuenta -> N personajes

## Notas / límites del diagrama

- Solo muestra persistencia actual (no incluye estado runtime en memoria del server).
- `equipped_spell_slots` está en JSON textual y se valida por schema en código.
