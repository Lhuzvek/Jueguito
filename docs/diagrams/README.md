# Diagramas de arquitectura

Índice de diagramas basados en el código del monorepo `ao-web`. Cada archivo incluye Mermaid, una guía rápida para draw.io y notas de simplificación.

## Cómo verlos

- **GitHub / GitLab**: el Mermaid suele renderizarse en la vista del `.md`.
- **VS Code / Cursor**: extensión “Markdown Preview Mermaid Support” o similar.
- **draw.io**: usar la sección *Estructura para draw.io* de cada archivo como lista de nodos y aristas.

## Índice

| Diagrama | Archivo | Qué muestra |
|----------|---------|-------------|
| Contexto del sistema | [system-context.md](./system-context.md) | Jugador, frontend, HTTP, WS, SQLite |
| Contenedores / módulos | [container-architecture.md](./container-architecture.md) | `apps/web` vs `game-server`, rutas clave |
| Auth y entrada al mundo | [auth-flow-diagram.md](./auth-flow-diagram.md) | Register/login → JWT → personajes → `session.connect` → `game.enter` |
| Gameplay en tiempo real | [gameplay-flow-diagram.md](./gameplay-flow-diagram.md) | Intención cliente → validación server → sync/broadcast |
| Modelo de datos | [data-model-diagram.md](./data-model-diagram.md) | `accounts` ↔ `characters` |
| Admin | [admin-flow-diagram.md](./admin-flow-diagram.md) | Rol admin, mensajes WS, runtime y sync |

## Orden sugerido de lectura

1. [system-context.md](./system-context.md) — panorama
2. [container-architecture.md](./container-architecture.md) — dónde vive cada cosa en el repo
3. [auth-flow-diagram.md](./auth-flow-diagram.md) — antes de tocar login/personajes
4. [gameplay-flow-diagram.md](./gameplay-flow-diagram.md) — antes de tocar protocolo o combate
5. [data-model-diagram.md](./data-model-diagram.md) — persistencia
6. [admin-flow-diagram.md](./admin-flow-diagram.md) — paneles admin y runtime

## Documentación relacionada

- Texto narrativo: `docs/01-architecture.md`, `docs/02-auth-flow.md`, etc.

## Notas

- Los diagramas son **simplificaciones**; el detalle fino está en el código y en las secciones *Notas / límites* de cada archivo.
