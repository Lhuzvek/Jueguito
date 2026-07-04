# 22. CI/CD Pipeline

## Objetivos del pipeline
- Evitar romper main.
- Ejecutar tests antes de merge.
- Validar build.
- Validar lint.
- Validar typecheck.
- Detectar dependencias vulnerables.
- Generar preview deploys.
- Documentar releases.

## Branching esperado
- main: producción estable.
- develop: integración.
- feature/*: cambios funcionales.
- fix/*: correcciones de bugs.
- docs/*: documentación.
- chore/*: mantenimiento.
- release/*: preparación de versión.

## Workflows de GitHub Actions propuestos

### ci.yml
Debe correr en PR y push a develop/main:
- checkout
- setup node
- npm ci
- npm run lint
- npm run typecheck
- npm run test
- npm run build

### security.yml
Debe correr:
- npm audit o pnpm audit
- dependency review en PR
- CodeQL si aplica
- secret scanning si está habilitado en GitHub

### Gates futuros de Fase 3
- levantar Supabase local/efímero
- aplicar migraciones desde cero
- generar/verificar tipos de DB si se adoptan
- ejecutar tests de RLS, constraints, idempotencia y proyecciones
- verificar que ningún bundle cliente contenga service role, DB URL o secretos Turnstile/Cron
- bloquear preview público mientras persista deuda crítica o fallen tests de autorización

### docs-check.yml
Debe validar:
- que cambios en src/ incluyan cambios en docs/ salvo excepciones explícitas
- que CHANGELOG.md se actualice para cambios relevantes
- que 20-ai-handoff.md se actualice para cambios grandes
- que no haya TODO crítico sin documentar

### release.yml futuro
Debe:
- crear tag
- generar changelog
- preparar release notes

## Vercel
- Preview deploy por PR.
- Deploy a producción desde main.
- Variables de entorno por ambiente.
- Rollback desde Vercel.
- Checks antes de producción.

## Scripts necesarios en package.json
- dev
- build
- start
- lint
- typecheck
- test
- test:watch
- test:coverage
- format
- format:check
- docs:check
- security:audit

## Reglas de merge
- No mergear si falla CI.
- No mergear si faltan tests.
- No mergear si docs están desactualizadas.
- No mergear cambios de reglas sin actualizar docs.
- No mergear dependencias nuevas sin justificar.
