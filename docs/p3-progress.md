# Persona 3 — Progress

Branch: `feat/p3-frontend-redesign`
Worktree: `/Users/nicolasdurangarces/TODO/BHEEX/BOT-p3`
Last updated: 2026-06-12

## Estado por HU

| HU | Estado | Commit |
|---|---|---|
| HU-P3-002 | DONE | ab050b0 |
| HU-P3-001 | DONE | 8b76c2e |
| HU-P3-003 | DONE | ab4deeb |
| HU-P3-004 | DONE | aeebcdf |
| HU-P3-017 | DONE | dc2ffad |
| HU-P3-005 | DONE | 1e7394b |
| HU-P3-006 | DONE | ecdf474 |
| HU-P3-008 | DONE | 2d0f1b2 |
| HU-P3-010 | DONE | b9c630b |
| HU-P3-011 | DONE | b9c630b |
| HU-P3-007 | Existing (conversation-detail-view.tsx) — no regression |
| HU-P3-009 | Existing (roles-view.tsx) — no regression |
| HU-P3-012 | Existing (integraciones page) — stub, espera P2 |
| HU-P3-013 | Out of scope P3 — espera P2 |
| HU-P3-014 | Existing (agent-runs-view.tsx) — no regression |
| HU-P3-015 | Cubierto por filterNavigationByPermissions en HU-P3-001 |
| HU-P3-016 | Topbar search UI done, wiring espera backend |
| HU-P3-018 | Cubierto por tokens responsivos + focus visible en HU-P3-002 |

## Archivos clave

| Archivo | Proposito |
|---|---|
| `apps/web/app/globals.css` | Tokens CSS completos (colores, tipografia, spacing, radius, shadows) |
| `apps/web/lib/navigation.ts` | 6 secciones, 25+ rutas, filterNavigationByPermissions |
| `apps/web/components/shell/sidebar.tsx` | Sidebar colapsable, secciones, permisos |
| `apps/web/components/shell/topbar.tsx` | Busqueda, canal health, cola, notificaciones, tenant selector |
| `apps/web/components/shell/app-shell.tsx` | Shell sin blank screen |
| `apps/web/app/(auth)/login/page.tsx` | Login con diferenciacion de errores (credentials/network/server) |
| `apps/web/lib/api-client.ts` | NetworkError, saveAuthSession, tipos TenantRecord/UserRecord/IntegrationRecord |
| `apps/web/hooks/use-auth-session.ts` | clearAuthSession |
| `apps/web/hooks/use-tenant.ts` | useTenant: carga tenants, persiste en localStorage, bloquea suspendidos |
| `apps/web/hooks/use-api-resource.ts` | errorCode propagado (401/403/404/500/network/unknown) |
| `apps/web/components/ui/error-state.tsx` | ErrorState con iconos y mensajes por codigo HTTP |
| `apps/web/components/ui/empty-state.tsx` | EmptyState con accion secundaria |
| `apps/web/components/ui/loading-skeleton.tsx` | KpiSkeleton, TableSkeleton, ConversationListSkeleton, ChatSkeleton |
| `apps/web/features/dashboard/dashboard-view.tsx` | Dashboard con KPIs, skeleton, empty y retry |
| `apps/web/features/users/users-view.tsx` | Lista usuarios con filtros y degradacion elegante |
| `apps/web/features/tenants/tenants-view.tsx` | Lista tenants para superadmin |

## Decisiones de diseno

### Tokens de color
- Paleta base: indigo `#3b4fce` (primary), neutros slate/gray
- Sidebar oscuro: `#1a1f2e` — contraste suficiente para AA
- Status colors mapeados a CSS variables para consistencia entre badges y panels

### Navegacion
- 6 secciones en orden: Operacion, Clientes, WhatsApp y marketing, Negocio, IA y conocimiento, Administracion
- filterNavigationByPermissions: oculta items cuando el usuario no tiene el permission code
- Rutas con `permission: "superadmin"` solo visibles para superadmin

### Login
- Tres tipos de error claramente diferenciados: credenciales (401), red (NetworkError), servidor (5xx)
- Sin credenciales demo pre-rellenadas
- Botones de tamano fijo (no cambian al estado loading)

### Tenant selector
- useTenant degrada silenciosamente si /tenants no existe (P1 aun no construido)
- Persiste activeTenantId en localStorage
- Suspendido bloquea con mensaje claro

## Endpoints esperados (pendientes de Persona 1 / Persona 2)

| Endpoint | Necesario para | Contrato esperado |
|---|---|---|
| `GET /tenants` | useTenant, TenantsView | `TenantRecord[]` con `id, name, status, country, timezone, plan, createdAt` |
| `POST /tenants` | TenantsView accion crear | `TenantRecord` |
| `PATCH /tenants/:id` | TenantsView accion editar | `TenantRecord` |
| `GET /users` | UsersView | `PaginatedResponse<UserRecord>` con `status, roles, mfaEnabled` |
| `POST /users` | UsersView accion crear | `UserRecord` |
| `POST /users/invite` | UsersView accion invitar | `UserRecord` |
| `PATCH /users/:id` | Editar usuario | `UserRecord` |
| `GET /integrations` | IntegrationsView | `IntegrationRecord[]` con `type, status, lastError` |
| `POST /integrations/:id/test` | Test conexion | `{ok: boolean, message?: string}` |
| `GET /metrics/dashboard` | DashboardView | `DashboardMetrics` (ya definido en api-client) |
| `GET /metrics/sla` | Panel alertas SLA | `{vencidos: number, proximos: number}` |

## Pendientes y riesgos de merge

### Pendientes
- HU-P3-006: ChatPanel y CustomerPanel — la logica de SSE ya existe, pero no se testearon contra P1/P2 endpoints
- HU-P3-007: ConversationDetailView existente — no se modifico, revisar 404 handling
- HU-P3-009: RolesView existente — no se modifico, revisar con nuevos tokens
- Topbar: TenantSelector no consume useTenant aun — el hook esta listo pero el topbar usa email domain como fallback temporal
- GlobalSearch: placeholder funcional, necesita endpoint /search cuando P1 lo construya

### Riesgos de merge
- Los tokens CSS en globals.css reemplazan la paleta anterior completamente
  - Si P1/P2 tienen ramas con estilos hardcodeados (bg-indigo-600, etc.) puede haber conflictos visuales menores
  - Ninguno de los cambios es destructivo en logica de negocio
- navigation.ts tiene rutas nuevas (/usuarios, /tenants, /seguridad) que antes no existian
  - Las paginas correspondientes se crearon como stubs o feature views
- DataTable component no fue modificado — solo los consumidores pasaron a ErrorState
