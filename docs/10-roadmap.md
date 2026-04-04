# 10 - Roadmap

## Deuda técnica real (corto plazo)

- **Revocación de sesión**: `logout` no invalida tokens.
- **Refresh tokens**: no implementados.
- **Rate-limit distribuido**: hoy en memoria por proceso.
- **Migraciones DB versionadas**: tablas se crean por código, sin historial de migraciones.
## Próximos pasos recomendados

## 1) Auth de producción

- refresh token rotatorio
- endpoint de refresh
- revocación server-side (tabla de sesiones/tokens)
- hardening de expiraciones y políticas

## 2) Persistencia de personaje más completa

- mapId y position persistidos
- último login/último logout
- estado adicional según diseño MMORPG (inventario/progresión)

## 3) Seguridad y operación

- rate limit con backend compartido (Redis)
- secrets management por entorno
- auditoría de acciones admin
- métricas y alertas básicas

## 4) Evolución del admin system

- permisos más granulares (no solo admin global)
- historial de cambios runtime (balance/classes/spells)
- opcional: persistir configuraciones admin y reaplicarlas al boot

## 5) Calidad de ingeniería

- tests de integración para:
  - register/login/characters/ownership
  - session.connect + game.enter
  - permisos admin
- scripts de bootstrap local (`dev:reset-db`, seed explícito)

## Pendientes a confirmar

- Estrategia final para migrar de SQLite local a motor multiusuario (si escala de alpha a beta).
- Política de naming de personajes (actualmente global unique).
