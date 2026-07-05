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

## Variables del corte actual
Quickplay necesita exactamente estas tres variables en Vercel Preview/Production:
- Pública: `NEXT_PUBLIC_SUPABASE_URL`, Project URL del proyecto Supabase.
- Pública: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, clave `sb_publishable_...` del proyecto. El código no usa el nombre legado `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Privada: `SUPABASE_SERVICE_ROLE_KEY`, solo para Route Handlers.

`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `SUPABASE_DB_URL`, `TURNSTILE_SECRET_KEY` y `CRON_SECRET` permanecen documentadas en `.env.example` para hardening futuro, pero no son necesarias para ejecutar el corte actual.

Reglas:
- Nada privado usa prefijo `NEXT_PUBLIC_`
- `.env.local` no se commitea
- Service role y DB URL solo se exponen a runtimes/tareas server-side autorizadas
- No pegar secretos en argumentos de shell, logs, commits ni capturas; usar los prompts interactivos de `vercel env add`.

## Preparación de Supabase Cloud
1. Crear o elegir un proyecto en Supabase y guardar su `PROJECT_REF` y contraseña de base.
2. En Authentication, habilitar Anonymous Sign-Ins. Los guests creados por `signInAnonymously()` usan el rol `authenticated`; no confundirlos con la API key pública.
3. Autenticar y vincular la CLI desde la raíz del repo:
   ```bash
   npx supabase login
   npx supabase link --project-ref <PROJECT_REF>
   npx supabase db push --dry-run
   npx supabase db push
   ```
4. Confirmar que se aplicó `supabase/migrations/202607040001_quickplay.sql` y ejecutar `npx supabase migration list`.
5. Verificar en Database que RLS está activa en `quickplay_queue`, `matches`, `match_players`, `match_selections` y `match_events`. No deben existir políticas de cliente sobre el estado canónico.
6. Verificar la policy privada sobre `realtime.messages`. La aplicación usa Broadcast privado en `player:{playerId}`; no usa Postgres Changes para exponer tablas completas.
7. Obtener Project URL, publishable key y service role desde Connect/API Keys. La service role nunca se usa en navegador.

Si `db push` no está disponible, copiar únicamente la migración versionada completa al SQL Editor del mismo proyecto y ejecutarla una sola vez. La CLI vinculada es preferible porque conserva historial y permite detectar drift.

## Preparación de Vercel
El proyecto está vinculado como `jueguito` y Vercel detectó Next.js con `next build` y output estándar. No requiere `vercel.json`.

Después de configurar Supabase Cloud, cargar las tres variables sin escribir sus valores en el comando:
```bash
npx vercel env add NEXT_PUBLIC_SUPABASE_URL preview
npx vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY preview
npx vercel env add SUPABASE_SERVICE_ROLE_KEY preview
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY production
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
npx vercel env ls
```

Primero crear un preview controlado con `npx vercel deploy`. Solo después del smoke remoto y de resolver el gate de seguridad usar `npx vercel deploy --prod`. Los cambios de variables solo afectan deployments nuevos.

## Smoke remoto entre dos usuarios
1. Abrir la URL en dos perfiles/dispositivos sin compartir almacenamiento local.
2. A entra con un nickname, pulsa Jugar y queda esperando.
3. B entra con otro nickname y ambos reciben el mismo match.
4. Confirmar en cada cliente: solo mano propia, dorsos/conteo rival y ausencia de carta rival antes del reveal.
5. Probar overlay, cierre con Esc, drag/drop y fallback click + confirmar.
6. Elegir en ambos: reveal conjunto, HP actualizado desde snapshot, ronda siguiente e historial público correcto.
7. Completar una partida y confirmar ganador.
8. Revisar consola, Vercel Function Logs y Supabase Auth/Postgres/Realtime Logs.
9. Ejecutar el smoke automatizado solo contra un entorno de QA desechable, porque limpia `quickplay_queue`:
   ```bash
   ONLINE_TEST_BASE_URL=https://<preview> \
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co \
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable> \
   SUPABASE_SERVICE_ROLE_KEY=<service-role> \
   npm run test:online:local
   ```

## Estado de preparación 2026-07-04
- Supabase CLI autenticada y vinculada al proyecto `rndhqcishwmvnodtssju`; la migración `202607040001_quickplay.sql` figura aplicada tanto local como remotamente.
- Anonymous Sign-Ins está habilitado y fue verificado creando y eliminando un guest temporal mediante API.
- Vercel CLI autenticada y proyecto `jueguito` vinculado. Las tres variables runtime están configuradas únicamente para Preview y sus valores permanecen cifrados.
- No queda ningún deployment activo: al no haber remoto Git, Vercel clasificó los intentos CLI como Production incluso sin `--prod`, con `--target=preview` y con metadata de rama; fueron eliminados para no exponer un build sin las variables Preview.
- El build y smoke local pasan.
- `security:audit` reporta una vulnerabilidad crítica de Next.js 14.2.15 y una moderada de PostCSS. Esto bloquea producción pública. No usar `npm audit fix --force`; la actualización debe ser una tarea separada y verificada.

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
