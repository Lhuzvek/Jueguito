# 21. OWASP Security Baseline

## Objetivo
Establecer una baseline de seguridad desde el inicio del proyecto, aunque el MVP sea local y sin login obligatorio. La intención es preparar la arquitectura para cuentas opcionales, ranked, realtime, torneos y servicios externos.

## OWASP Top 10 Web App Security Risks y controles aplicables

### 1. Broken Access Control
- Validar server-side todas las acciones de juego.
- No confiar en playerId ni roomId enviados por el cliente.
- Validar pertenencia a room, match, tournament o queue.
- En fases futuras, usar RLS en Supabase para limitar acceso a datos.
- Separar claramente una guest session de una cuenta real futura.

### 2. Cryptographic Failures
- No guardar secretos en el repositorio.
- Usar HTTPS en producción.
- Mantener variables de entorno en Vercel y servicios externos.
- No loguear tokens, claves ni datos sensibles.
- Si se agregan sesiones, firmar o hashear tokens adecuados.

### 3. Injection
- Validar inputs externos de manera estricta.
- Usar clientes de base de datos o query builder seguros.
- No concatenar SQL ni payloads de forma insegura.
- Sanitizar y limitar nicknames.
- Validar payloads con schemas tipados.

### 4. Insecure Design
- Mantener server-authoritative desde la fase online.
- No resolver partidas en el cliente en producción.
- Diseñar anti-cheat desde el inicio.
- Realizar threat modeling para ranked, salas y torneos.

### 5. Security Misconfiguration
- Configurar headers de seguridad.
- Revisar CORS y políticas de acceso.
- No exponer variables privadas como NEXT_PUBLIC.
- Desactivar logs verbosos en producción.
- Revisar políticas y permisos de Supabase y servicios externos.

### 6. Vulnerable and Outdated Components
- Usar Dependabot o Renovate.
- Ejecutar npm audit o pnpm audit periódicamente.
- Revisar dependencias nuevas antes de merge.
- Evitar paquetes innecesarios.

### 7. Identification and Authentication Failures
- El MVP no usa login, pero las guest sessions deben ser seguras.
- En el futuro, agregar login opcional con protección contra session fixation.
- Mantener expiración de sesiones y revocación.
- Añadir rate limiting en auth futura.

### 8. Software and Data Integrity Failures
- Mantener CI obligatorio.
- Versionar lockfiles.
- Verificar build y tests antes de merge.
- No ejecutar scripts desconocidos sin revisión.
- Proteger ramas principales.

### 9. Security Logging and Monitoring Failures
- Registrar acciones críticas de juego y seguridad.
- Mantener logs de errores y eventos importantes.
- Asegurar trazabilidad de partidas y cambios de estado.
- Preparar alertas futuras para abuso y fallos.

### 10. Server-Side Request Forgery
- Evitar fetch arbitrario desde el servidor si no es necesario.
- Usar allowlist para integraciones externas.
- No aceptar URLs libres de usuarios sin validación.

## Estado actual de seguridad
- La auditoría ejecutada con npm audit --omit=dev --audit-level=high reporta 2 vulnerabilidades conocidas:
  - 1 crítica en Next.js (rango afectado 0.9.9 - 16.3.0-canary.5)
  - 1 moderada en PostCSS (paquete transitivo de Next.js)
- Estas vulnerabilidades deben tratarse como deuda de seguridad pendiente y como bloqueo para producción hasta que se actualicen las dependencias o se aplique un parche compatible.
- Mientras tanto, el pipeline de seguridad debe marcar el estado como fallido o warning explícito en PRs y no permitir despliegues a producción sin seguimiento.

## Baseline aprobada para Supabase futuro
- Auth anonymous entrega identidad temporal; no equivale a usar acceso público con una publishable key.
- RLS obligatoria para datos, Broadcast y Presence.
- Service role exclusivamente server-side, nunca en browser, logs ni variables `NEXT_PUBLIC_`.
- Turnstile/CAPTCHA, rate limiting y limpieza programada para abuso de guests.
- PostgreSQL/snapshots son fuente de verdad; eventos Realtime pueden perderse y deben recuperarse por versión.
- No usar Postgres Changes sobre tablas privadas completas.
- Resolver la deuda actual de Next.js/PostCSS antes de cualquier preview público o producción.

## OWASP ASVS / controles futuros
Controles recomendados para implementar progresivamente:
- validación de inputs
- control de sesiones
- autorización y pertenencia
- logging seguro
- manejo de errores sin fugas
- protección de datos sensibles
- configuración segura de entorno

## Reglas de seguridad del proyecto
- Todo input externo se valida.
- Toda acción de juego se valida server-side en producción.
- Nada sensible en el cliente.
- Nada sensible en logs.
- No hardcodear secretos.
- No usar NEXT_PUBLIC para claves privadas.
- El cliente solo envía intenciones.
- El servidor decide resultados.
- El ranked futuro debe tener validaciones extra.

## Headers de seguridad recomendados
Para Next.js y Vercel, aplicar progresivamente:
- Content-Security-Policy
- X-Frame-Options
- X-Content-Type-Options
- Referrer-Policy
- Permissions-Policy
- Strict-Transport-Security

## Rate limiting futuro
Aplicar límites a:
- create room
- join room
- submit move
- quickplay
- create tournament
- nickname changes
- login futuro
- ranked queue

## Privacidad
- Guardar solo datos indispensables.
- No guardar claves ni secretos en logs.
- Tratar nicknames como datos de usuario.
- Definir retención de logs y borrado futuro de cuentas.
- Evitar almacenar IPs innecesariamente si no son necesarias para el MVP.
