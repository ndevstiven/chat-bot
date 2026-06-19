# P1 Progress - Persona 1: Plataforma, Seguridad y Administración

Rama: `feat/p1-platform-security`
Base: `feat/ai-support-platform` (commit 4c6483b)

## Estado por HU

| HU | Nombre | Estado | Endpoints / Archivos clave |
|---|---|---|---|
| HU-P1-001 | CRUD de tenants | COMPLETA | `POST /api/v1/tenants`, `GET /api/v1/tenants`, `GET /api/v1/tenants/:id`, `PATCH /api/v1/tenants/:id` |
| HU-P1-002 | Contexto multi-tenant en JWT | COMPLETA | `POST /api/v1/auth/switch-tenant`, login incluye tenantId/permisos en JWT |
| HU-P1-003 | CRUD de usuarios por tenant | COMPLETA | `POST /api/v1/users`, `GET /api/v1/users`, `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id`, `PUT /api/v1/users/:id/roles` |
| HU-P1-004 | Invitación con token expirable | COMPLETA | `POST /api/v1/users/invite`, `POST /api/v1/users/accept-invitation` (Public) |
| HU-P1-005 | Refresh token rotativo | COMPLETA | `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` |
| HU-P1-006 | Recuperación de contraseña | COMPLETA | `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` (ambas Public) |
| HU-P1-007 | MFA básico | COMPLETA | `POST /api/v1/auth/mfa/verify`, campo `mfaEnabled` en User |
| HU-P1-008 | Catálogo de permisos | COMPLETA | Seed con 36 permisos en 10 módulos. `GET /api/v1/permissions` |
| HU-P1-009 | CRUD de roles por tenant | COMPLETA | `POST /api/v1/roles`, `GET /api/v1/roles`, `GET /api/v1/roles/:id`, `PATCH /api/v1/roles/:id`, `POST /api/v1/roles/:id/duplicate` |
| HU-P1-010 | Guard de permisos en API | COMPLETA | `PermissionsGuard` con código estable `PERMISSIONS_DENIED`, `JwtAuthGuard` con MFA check |
| HU-P1-011 | Auditoría inmutable con filtros | COMPLETA | `GET /api/v1/audit-logs?actorUserId=&entityType=&action=&from=&to=&page=&limit=` |
| HU-P1-012 | Enmascarado/hash de datos sensibles | COMPLETA | `AuditService.stripSecrets()` - redacta password*, token*, secret*, apiKey*, credential*, mfaSecret* |
| HU-P1-013 | Config operativa por tenant | COMPLETA | `GET /api/v1/tenant-config`, `PATCH /api/v1/tenant-config` — Megaloto/Quiniela activos, Deportivas fase 2 deshabilitado |
| HU-P1-014 | Modelo de canales | COMPLETA | `GET /api/v1/channels`, `PUT /api/v1/channels`, `PATCH /api/v1/channels/:type/status` |
| HU-P1-015 | Permisos frontend por ruta | FUERA DE ALCANCE | Frontend - responsabilidad de Persona 3 |

## Archivos clave creados/modificados

### Nuevos módulos
- `apps/api/src/modules/tenants/` — TenantsService + Controller + DTOs
- `apps/api/src/modules/tenant-config/` — TenantConfigService + Controller + DTOs
- `apps/api/src/modules/channels/` — ChannelsService + Controller + DTOs
- `apps/api/src/modules/rbac/dto/` — CreateRoleDto, UpdateRoleDto

### Modificados
- `apps/api/src/modules/auth/auth.service.ts` — refresh token, switch-tenant, forgot/reset password, MFA
- `apps/api/src/modules/auth/auth.controller.ts` — nuevos endpoints
- `apps/api/src/modules/auth/auth.module.ts` — import AuditModule
- `apps/api/src/modules/users/users.service.ts` — CRUD completo + invitaciones
- `apps/api/src/modules/users/users.controller.ts` — CRUD completo
- `apps/api/src/modules/users/users.module.ts` — import AuditModule
- `apps/api/src/modules/rbac/rbac.service.ts` — CRUD roles completo
- `apps/api/src/modules/rbac/roles.controller.ts` — CRUD + duplicate
- `apps/api/src/modules/rbac/rbac.module.ts` — import AuditModule
- `apps/api/src/modules/audit/audit.service.ts` — método log() + stripSecrets + list con filtros
- `apps/api/src/modules/audit/audit.controller.ts` — filtros por query params
- `apps/api/src/common/guards/permissions.guard.ts` — código estable PERMISSIONS_DENIED
- `apps/api/src/common/guards/jwt-auth.guard.ts` — rechazo de tokens MFA parciales
- `apps/api/src/app.module.ts` — registra TenantsModule, TenantConfigModule, ChannelsModule
- `apps/api/prisma/schema.prisma` — TenantStatus enum, User nuevos campos, Role isActive, RefreshToken, UserInvitation, PasswordReset, TenantConfig, ChannelConfig
- `apps/api/prisma/seed.ts` — catálogo completo de 36 permisos, 3 roles sistema, seed Apostala Paraguay

### Tests
- `apps/api/src/common/guards/tests/permissions.guard.test.ts` — 6 tests (401/403/permitido)
- `apps/api/src/modules/auth/tests/auth.service.test.ts` — 9 tests (tokens, contraseñas, secretos)
- `apps/api/src/modules/tenants/tests/tenants.service.test.ts` — 9 tests (validaciones business logic)

### Migración
- `apps/api/prisma/migrations/20260612000000_p1_platform_security/migration.sql`

## Cambios a schema.prisma

### Enums nuevos
- `TenantStatus`: `active | suspended | inactive`
- `ChannelType`: `webchat | whatsapp | instagram`
- `ChannelStatus`: `active | inactive | degraded`
- `UserStatus`: + `INVITED` (nuevo valor)

### Modelo Tenant
- `name`: ahora `@unique`
- `status`: ahora `TenantStatus` enum (antes `String`)
- `timezone`: default cambiado a `America/Asuncion`
- Campos nuevos: `country String @default("PY")`, `plan String @default("starter")`
- Relaciones nuevas: `refreshTokens`, `invitations`, `passwordResets`, `channelConfigs`, `tenantConfig`

### Modelo User
- Campos nuevos: `isSuperAdmin Boolean`, `mfaSecret String?`, `passwordHistory Json`
- Relaciones nuevas: `refreshTokens`, `invitations`, `passwordResets`

### Modelo Role
- Campos nuevos: `isActive Boolean @default(true)`, `updatedAt DateTime`

### Modelos nuevos
- `RefreshToken` (HU-P1-005)
- `UserInvitation` (HU-P1-004)
- `PasswordReset` (HU-P1-006)
- `TenantConfig` (HU-P1-013)
- `ChannelConfig` (HU-P1-014)

## Instrucciones para migración cuando haya DB

```bash
# Opción A: prisma migrate dev (entorno dev con DB viva)
cd apps/api && npx prisma migrate dev

# Opción B: aplicar SQL manual en producción
psql $DATABASE_URL < apps/api/prisma/migrations/20260612000000_p1_platform_security/migration.sql

# Regenerar cliente Prisma
cd apps/api && npx prisma generate

# Ejecutar seed (crea Apostala Paraguay + permisos + roles + usuario admin)
cd apps/api && npx prisma db seed
```

## Decisiones técnicas

1. **TenantStatus como enum Prisma**: se convirtió `Tenant.status` de `String` a enum tipado para evitar valores inválidos.
2. **Hash SHA-256 para tokens**: refresh tokens, invitaciones y resets nunca se guardan en claro; se almacena el hash SHA-256 y se envía el raw al cliente.
3. **Family ID en RefreshToken**: permite revocar toda una familia en detección de reuso, previniendo session hijacking.
4. **passwordHistory como Json**: almacena últimos 5 hashes para prevenir reutilización de contraseñas.
5. **AuditService.log() nunca rompe el flujo**: los errores de escritura de auditoría se loguean pero no propagan excepción.
6. **stripSecrets() en AuditService**: lista de palabras clave bloqueadas aplicada recursivamente antes de persistir metadata.
7. **MFA con adaptador demo**: se implementa el flujo completo (partial token + verify endpoint) con una función de OTP determinista basada en SHA-256. En producción se reemplaza con una librería TOTP (otplib).
8. **@Public() explícito**: todos los endpoints públicos deben marcarse con `@Public()`, el default es autenticación requerida.
9. **TenantConfig products**: Megaloto y Quiniela `enabled: true` por defecto; Deportivas `enabled: false, phase: 2` según requerimiento de Apostala fase 1.

## Riesgos de merge

1. **Enum TenantStatus**: La migración convierte `Tenant.status TEXT` a enum. Si hay valores distintos de `active/suspended/inactive` en datos existentes, el CAST falla. Verificar con `SELECT DISTINCT status FROM "Tenant"` antes de migrar.
2. **Tenant.name UNIQUE**: Si hay tenants duplicados por nombre en datos existentes, la constraint falla. Verificar con `SELECT name, COUNT(*) FROM "Tenant" GROUP BY name HAVING COUNT(*) > 1`.
3. **Role.updatedAt NOT NULL**: La migración hace UPDATE de `updatedAt = createdAt` para filas existentes. Funciona si no hay roles con `createdAt NULL`, lo cual no debería ocurrir dado el default.
4. **Seed cambia tenant demo**: El seed actualiza el nombre del tenant demo a "Apostala Paraguay". Si Persona 2 o 3 usa el tenant por ID (00000000-0000-4000-8000-000000000001), el ID no cambia, solo el nombre.
5. **PermissionsGuard respuesta cambiada**: La respuesta 403 ahora incluye campo `code: "PERMISSIONS_DENIED"` y `required: [...]`. Si Persona 3 hace parsing del mensaje, debe adaptar al nuevo formato.

## Pendientes / Notas para siguiente sesión

- La implementación MFA es un adaptador demo. Para producción: instalar `otplib` y reemplazar `generateDemoOtp()` con `authenticator.verify()`.
- `POST /api/v1/users/invite`: actualmente retorna `{ message, expiresAt }` sin el rawToken. En producción se conecta a un servicio de email (SendGrid/SES).
- `POST /api/v1/auth/forgot-password`: idem, el rawToken se envía por email, no se retorna en la respuesta.
- Los endpoints de `tenants` requieren permiso `tenants.manage` o `tenants.view`. En la implementación actual, un superAdmin necesita tener estos permisos en su rol. Considerar un mecanismo de superAdmin bypass para rutas de sistema.
