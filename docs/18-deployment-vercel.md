# 18. Deployment Vercel

## Recomendación
- Desplegar el frontend de Next.js en Vercel
- Mantener la lógica del juego en el proyecto principal
- Separar el backend o realtime en servicios posteriores si se necesita

## Consideraciones
- Vercel es adecuado para el frontend del MVP
- Realtime y lógica de servidor deben planificarse con un servicio adicional en fases posteriores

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
