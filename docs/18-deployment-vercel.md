# 18. Deployment Vercel

## Recomendación
- Desplegar el frontend de Next.js en Vercel
- Mantener la lógica del juego en el proyecto principal
- Ejecutar futuros Route Handlers server-authoritative en Vercel
- Usar Supabase gestionado para PostgreSQL, Auth anonymous y Realtime

## Consideraciones
- Vercel es adecuado para el frontend del MVP
- Las Vercel Functions no alojarán WebSockets propios; Supabase Realtime mantendrá las conexiones
- Los Route Handlers deben ser breves, idempotentes y persistir antes de publicar
- Preview, staging y producción deben usar proyectos/credenciales Supabase separados cuando el rollout lo requiera

## Variables futuras por ambiente
- Públicas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- Privadas: `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `TURNSTILE_SECRET_KEY`, `CRON_SECRET`
- Nada privado usa prefijo `NEXT_PUBLIC_`
- `.env.local` no se commitea
- Service role y DB URL solo se exponen a runtimes/tareas server-side autorizadas

## CI/CD con GitHub Actions
- Preview deploy por PR
- Producción desde main
- Validaciones previas obligatorias antes del deploy
- Rollback desde Vercel si falla la release

## Variables por ambiente
- desarrollo local
- preview
- producción

## Security headers
- CSP
- X-Frame-Options
- X-Content-Type-Options
- Referrer-Policy
- Permissions-Policy

## Checklist de deploy
- build OK
- tests OK
- variables OK
- changelog actualizado
- release notes preparadas
- rollback definido
- deuda crítica Next.js/PostCSS resuelta antes de preview público o producción
- migraciones, RLS y tests negativos aprobados
- variables públicas/privadas auditadas por ambiente
- Auth anonymous habilitado en Supabase y controles antiabuso configurados
- migración `202607040001_quickplay.sql` aplicada y verificada
- canales privados de Realtime habilitados y política `realtime.messages` probada con dos guests

## Desarrollo local verificado
- `supabase start` levanta PostgreSQL, Auth anonymous y Realtime con `supabase/config.toml`.
- `supabase db reset` aplica migraciones y seed vacío.
- Con Next ejecutándose con las credenciales locales en variables de proceso, `npm run test:online:local` valida el flujo completo.
- Las claves que imprime la CLI son exclusivas del stack local y no deben copiarse al repositorio ni reutilizarse en producción.
