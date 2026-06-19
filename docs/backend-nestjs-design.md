# Diseno Backend NestJS

## Plataforma de atencion al cliente con IA integrada a WhatsApp Business API

### 1. Objetivo

Definir la arquitectura backend para una plataforma SaaS omnicanal de atencion al cliente con IA, agentes humanos, WhatsApp Business API, PostgreSQL, Redis, colas, auditoria e integraciones con APIs internas de apuestas, facturacion, pagos, premios y usuarios.

El backend debe ser modular, multi-tenant, seguro, auditable, escalable y preparado para procesamiento asincrono.

### 2. Stack Tecnico Recomendado

```txt
Framework: NestJS
Runtime: Node.js 20+
Lenguaje: TypeScript strict
Base de datos: PostgreSQL
ORM: Prisma o TypeORM
Cache/colas: Redis + BullMQ
Auth: JWT + refresh tokens + MFA opcional
Validacion: class-validator / Zod
Documentacion API: OpenAPI / Swagger
Logs: Pino
Tracing: OpenTelemetry
Storage: S3 compatible
Testing: Jest + Supertest + Testcontainers
```

Recomendacion practica: usar Prisma si se prioriza productividad y migraciones claras; usar TypeORM si el equipo prefiere decoradores y entidades acopladas a NestJS.

### 3. Estructura De Carpetas

```txt
apps/api/src
  main.ts
  app.module.ts

  config/
    app.config.ts
    database.config.ts
    redis.config.ts
    whatsapp.config.ts
    jwt.config.ts

  common/
    decorators/
      current-user.decorator.ts
      tenant.decorator.ts
      permissions.decorator.ts
      public.decorator.ts
    guards/
      jwt-auth.guard.ts
      permissions.guard.ts
      tenant.guard.ts
      webhook-signature.guard.ts
    interceptors/
      audit.interceptor.ts
      response-envelope.interceptor.ts
      correlation-id.interceptor.ts
    filters/
      http-exception.filter.ts
      domain-exception.filter.ts
    pipes/
      validation.pipe.ts
    errors/
      domain-error.ts
      integration-error.ts
      error-codes.ts
    types/
      request-context.type.ts

  database/
    database.module.ts
    prisma.service.ts
    transaction.service.ts

  redis/
    redis.module.ts
    redis.service.ts

  queues/
    queues.module.ts
    queue.constants.ts
    processors/
      whatsapp-inbound.processor.ts
      whatsapp-outbound.processor.ts
      campaign-dispatch.processor.ts
      ai-classification.processor.ts
      audit.processor.ts

  modules/
    auth/
    tenants/
    users/
    roles/
    permissions/
    contacts/
    conversations/
    messages/
    tickets/
    whatsapp/
    ai/
    templates/
    campaigns/
    receipts/
    invoices/
    bets/
    prizes/
    payments/
    claims/
    audit/
    integrations/
    files/
    reports/
    health/
```

### 4. Modulos NestJS

#### 4.1 AuthModule

Responsabilidades:

- Login.
- Refresh token.
- Logout.
- Hash de contrasenas.
- MFA opcional.
- Emision y revocacion de tokens.

Controladores:

```txt
AuthController
  POST /auth/login
  POST /auth/refresh
  POST /auth/logout
  GET  /auth/me
```

Servicios:

```txt
AuthService
TokenService
PasswordService
SessionService
MfaService
```

DTOs:

```txt
LoginDto
RefreshTokenDto
EnableMfaDto
VerifyMfaDto
```

#### 4.2 UsersModule

Responsabilidades:

- Gestion de usuarios internos.
- Estados de usuario.
- Asignacion de roles.

Controladores:

```txt
UsersController
  GET    /users
  POST   /users
  GET    /users/:id
  PATCH  /users/:id
  POST   /users/:id/disable
  PUT    /users/:id/roles
```

Servicios:

```txt
UsersService
UserRolesService
```

#### 4.3 RolesPermissionsModule

Responsabilidades:

- Roles por tenant.
- Catalogo de permisos.
- Matriz de permisos.

Controladores:

```txt
RolesController
PermissionsController
```

Entidades:

```txt
Role
Permission
RolePermission
UserRole
```

#### 4.4 TenantsModule

Responsabilidades:

- Empresas cliente.
- Configuracion multi-tenant.
- Planes y limites.

Controladores:

```txt
TenantsController
TenantSettingsController
```

#### 4.5 WhatsAppModule

Responsabilidades:

- Webhooks de Meta.
- Validacion de firma.
- Normalizacion de eventos.
- Envio de mensajes.
- Estados de entrega.
- Plantillas.

Controladores:

```txt
MetaWebhookController
  GET  /webhooks/meta/whatsapp
  POST /webhooks/meta/whatsapp

WhatsAppMessagesController
  POST /whatsapp/messages
  POST /whatsapp/templates/:templateId/send
```

Servicios:

```txt
MetaWebhookService
WhatsAppSignatureService
WhatsAppEventNormalizer
WhatsAppSendService
WhatsAppTemplateSyncService
WhatsAppStatusService
```

#### 4.6 ConversationsModule

Responsabilidades:

- Conversaciones por canal.
- Asignacion a agentes.
- Estados.
- Cierre y reapertura.
- Etiquetas.

Controladores:

```txt
ConversationsController
  GET   /conversations
  GET   /conversations/:id
  POST  /conversations/:id/assign
  POST  /conversations/:id/transfer
  POST  /conversations/:id/close
  POST  /conversations/:id/reopen
```

Servicios:

```txt
ConversationsService
ConversationAssignmentService
ConversationStateMachine
ConversationRealtimeGateway
```

#### 4.7 MessagesModule

Responsabilidades:

- Persistencia de mensajes.
- Envio saliente.
- Adjuntos.
- Estados de entrega.
- Idempotencia.

Controladores:

```txt
MessagesController
  GET  /conversations/:conversationId/messages
  POST /conversations/:conversationId/messages
  POST /messages/:messageId/retry
```

Servicios:

```txt
MessagesService
OutboundMessageService
MessageAttachmentService
MessageStatusService
```

#### 4.8 ContactsModule

Responsabilidades:

- Perfil del cliente.
- Identidades externas.
- Validacion de identidad.
- Historial consolidado.

Controladores:

```txt
ContactsController
  GET   /contacts
  POST  /contacts
  GET   /contacts/:id
  PATCH /contacts/:id
  GET   /contacts/:id/history
  POST  /contacts/:id/verify-identity
```

Servicios:

```txt
ContactsService
ContactIdentityService
IdentityVerificationService
CustomerHistoryService
```

#### 4.9 TicketsModule

Responsabilidades:

- Casos formales.
- SLA.
- Comentarios.
- Evidencias.
- Timeline.

Controladores:

```txt
TicketsController
  GET   /tickets
  POST  /tickets
  GET   /tickets/:id
  PATCH /tickets/:id
  POST  /tickets/:id/assign
  POST  /tickets/:id/comment
  POST  /tickets/:id/resolve
  POST  /tickets/:id/close
```

Servicios:

```txt
TicketsService
TicketSlaService
TicketEventsService
TicketAssignmentService
```

#### 4.10 AiModule

Responsabilidades:

- Clasificacion de intencion.
- Extraccion de entidades.
- Ejecucion de flujos.
- RAG.
- Sugerencias para agente.
- Guardrails.

Controladores:

```txt
AiController
  POST /ai/classify
  POST /ai/suggest-reply
  POST /ai/execute-flow
  GET  /ai/runs/:id

AiFlowsController
  GET   /ai/flows
  POST  /ai/flows
  PATCH /ai/flows/:id
  POST  /ai/flows/:id/publish
```

Servicios:

```txt
AiOrchestratorService
IntentClassifierService
EntityExtractorService
AiPolicyGuardService
AiFlowEngineService
RagService
PromptBuilderService
HumanHandoffService
```

#### 4.11 TemplatesModule

Responsabilidades:

- Plantillas WhatsApp.
- Variables.
- Sincronizacion con Meta.
- Estados de aprobacion.

Controladores:

```txt
TemplatesController
  GET  /whatsapp/templates
  POST /whatsapp/templates
  POST /whatsapp/templates/:id/submit
  GET  /whatsapp/templates/:id/sync-status
```

#### 4.12 CampaignsModule

Responsabilidades:

- Campanas.
- Audiencias.
- Programacion.
- Dispatch por cola.
- Metricas.

Controladores:

```txt
CampaignsController
  GET  /campaigns
  POST /campaigns
  GET  /campaigns/:id
  POST /campaigns/:id/schedule
  POST /campaigns/:id/pause
  POST /campaigns/:id/cancel
  GET  /campaigns/:id/metrics
```

Servicios:

```txt
CampaignsService
CampaignAudienceService
CampaignSchedulerService
CampaignMetricsService
```

#### 4.13 TransactionalModules

Modulos transaccionales que consumen APIs internas o cache local.

```txt
ReceiptsModule
InvoicesModule
BetsModule
PaymentsModule
PrizesModule
ClaimsModule
```

Controladores:

```txt
GET  /customers/:contactId/receipts
POST /customers/:contactId/receipts/:receiptId/resend

GET  /customers/:contactId/invoices
POST /customers/:contactId/invoices/:invoiceId/resend

GET  /customers/:contactId/bets
GET  /customers/:contactId/payments
GET  /customers/:contactId/prizes
POST /customers/:contactId/payments/claims
```

Servicios:

```txt
ReceiptsService
InvoicesService
BetsService
PaymentsService
PrizesService
ClaimsService
```

#### 4.14 IntegrationsModule

Responsabilidades:

- Configurar APIs externas/internas.
- Adaptadores.
- Credenciales cifradas.
- Logs de integracion.
- Health checks.

Controladores:

```txt
IntegrationsController
  GET   /integrations
  POST  /integrations
  PATCH /integrations/:id
  PUT   /integrations/:id/credentials
  POST  /integrations/:id/test
  GET   /integrations/:id/events
```

Servicios:

```txt
IntegrationsService
CredentialsVaultService
IntegrationEventsService
IntegrationHealthService
```

Adaptadores:

```txt
BettingCoreAdapter
BillingAdapter
PaymentsAdapter
PrizesAdapter
UsersAdapter
MetaWhatsAppAdapter
AiProviderAdapter
StorageAdapter
```

#### 4.15 AuditModule

Responsabilidades:

- Auditoria append-only.
- Registro asincrono.
- Consulta controlada.

Controladores:

```txt
AuditController
  GET /audit-logs
  GET /audit-logs/:id
```

Servicios:

```txt
AuditService
AuditWriterService
AuditQueryService
```

### 5. Entidades Principales

#### 5.1 Tenant

```ts
type Tenant = {
  id: string;
  name: string;
  status: "active" | "suspended" | "trial" | "cancelled";
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
};
```

#### 5.2 User

```ts
type User = {
  id: string;
  tenantId: string | null;
  email: string;
  fullName: string;
  passwordHash: string;
  mfaEnabled: boolean;
  status: "active" | "disabled" | "locked";
  createdAt: Date;
};
```

#### 5.3 Contact

```ts
type Contact = {
  id: string;
  tenantId: string;
  primaryPhone: string;
  fullName?: string;
  documentType?: string;
  documentNumberHash?: string;
  documentNumberMasked?: string;
  verified: boolean;
  status: "active" | "blocked" | "deleted";
};
```

#### 5.4 Conversation

```ts
type Conversation = {
  id: string;
  tenantId: string;
  contactId: string;
  channelId: string;
  status: "new" | "open" | "waiting_agent" | "pending_customer" | "pending_external" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "critical";
  assignedUserId?: string;
  lastMessageAt: Date;
  closedAt?: Date;
};
```

#### 5.5 Message

```ts
type Message = {
  id: string;
  tenantId: string;
  conversationId: string;
  providerMessageId?: string;
  direction: "inbound" | "outbound" | "internal" | "system";
  senderType: "customer" | "agent" | "ai" | "system";
  type: "text" | "image" | "document" | "audio" | "template" | "interactive" | "system";
  body: string;
  status: "received" | "queued" | "sent" | "delivered" | "read" | "failed";
  metadata: Record<string, unknown>;
};
```

#### 5.6 Ticket

```ts
type Ticket = {
  id: string;
  tenantId: string;
  contactId: string;
  conversationId?: string;
  categoryId?: string;
  assignedUserId?: string;
  intent?: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "waiting_customer" | "waiting_external" | "resolved" | "closed";
  slaDueAt?: Date;
};
```

#### 5.7 AuditLog

```ts
type AuditLog = {
  id: string;
  tenantId: string;
  actorType: "user" | "ai" | "system" | "integration";
  actorUserId?: string;
  action: string;
  entityType: string;
  entityId: string;
  ipAddress?: string;
  userAgent?: string;
  correlationId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
};
```

### 6. DTOs

Ejemplo de DTOs por modulo.

#### Auth

```ts
export class LoginDto {
  email: string;
  password: string;
  mfaCode?: string;
}

export class RefreshTokenDto {
  refreshToken: string;
}
```

#### Conversations

```ts
export class ListConversationsQueryDto {
  status?: string;
  assignedUserId?: string;
  channel?: string;
  priority?: string;
  intent?: string;
  search?: string;
  page = 1;
  limit = 20;
}

export class AssignConversationDto {
  userId: string;
  reason?: string;
}

export class CloseConversationDto {
  resolution: string;
  closeTicketIds?: string[];
}
```

#### Messages

```ts
export class SendMessageDto {
  type: "text" | "template" | "document" | "image";
  body?: string;
  templateId?: string;
  variables?: Record<string, string>;
  attachmentIds?: string[];
  internalNote?: boolean;
}
```

#### Tickets

```ts
export class CreateTicketDto {
  contactId: string;
  conversationId?: string;
  categoryId?: string;
  intent?: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high" | "critical";
}

export class ResolveTicketDto {
  resolution: string;
}
```

#### Campaigns

```ts
export class CreateCampaignDto {
  name: string;
  templateId: string;
  segmentDefinition: Record<string, unknown>;
  scheduledAt?: string;
}
```

#### Webhooks

```ts
export class MetaWebhookVerificationDto {
  "hub.mode": string;
  "hub.verify_token": string;
  "hub.challenge": string;
}

export class MetaWebhookPayloadDto {
  object: string;
  entry: unknown[];
}
```

### 7. Autenticacion

#### Estrategia

```txt
Access token JWT: 15 minutos
Refresh token: 7 a 30 dias, rotativo
MFA: obligatorio para administradores
Session store: Redis o PostgreSQL
Revocacion: jti blacklist o tabla de sesiones
```

Claims JWT:

```json
{
  "sub": "user-id",
  "tenantId": "tenant-id",
  "roles": ["agent"],
  "permissions": ["conversations.read", "conversations.reply"],
  "jti": "token-id"
}
```

Guards:

```txt
JwtAuthGuard
TenantGuard
PermissionsGuard
MfaGuard
```

Decoradores:

```txt
@CurrentUser()
@Tenant()
@Permissions("tickets.assign")
@Public()
```

### 8. Roles Y Permisos

Roles base:

```txt
superadmin
tenant_admin
supervisor
agent
auditor
analyst
```

Permisos principales:

```txt
conversations.read
conversations.reply
conversations.assign
contacts.read
contacts.read_sensitive
tickets.create
tickets.assign
tickets.resolve
campaigns.create
campaigns.launch
templates.manage
customers.balance.read
customers.bets.read
customers.payments.read
customers.prizes.read
claims.approve
integrations.manage
roles.manage
audit.read
settings.manage
```

Regla: los permisos deben evaluarse en cada endpoint y en cada consulta sensible, no solo en el frontend.

### 9. Webhooks De Meta

#### 9.1 Verificacion

```txt
GET /webhooks/meta/whatsapp
```

Flujo:

1. Recibir `hub.mode`, `hub.verify_token`, `hub.challenge`.
2. Comparar token contra configuracion del tenant/canal.
3. Responder `hub.challenge`.

#### 9.2 Recepcion De Eventos

```txt
POST /webhooks/meta/whatsapp
```

Flujo tecnico:

1. Capturar payload crudo.
2. Validar `X-Hub-Signature-256`.
3. Resolver tenant por `phone_number_id` o WABA.
4. Guardar evento crudo.
5. Aplicar idempotencia.
6. Responder `200 OK` rapido.
7. Publicar en cola `whatsapp.inbound`.

#### 9.3 Procesamiento Asincrono

Processor:

```txt
WhatsAppInboundProcessor
  normalize event
  upsert contact
  open conversation
  persist inbound message
  enqueue ai.classification
  emit websocket event
  audit event
```

Reglas:

- No confiar en orden de eventos.
- No duplicar mensajes por reintentos de Meta.
- No ejecutar IA dentro del request del webhook.
- Guardar payload crudo para diagnostico.

### 10. Gestion De Conversaciones

State machine:

```txt
new -> open
new -> waiting_agent
open -> pending_customer
open -> pending_external
open -> resolved
resolved -> closed
closed -> open solo si reabre
```

Reglas:

- Toda conversacion pertenece a un tenant y contacto.
- Una conversacion cerrada no recibe respuesta de agente sin reabrirse.
- Una conversacion puede tener un agente o una cola asignada.
- Las acciones deben emitir eventos WebSocket.

Eventos:

```txt
conversation.created
conversation.assigned
conversation.transferred
conversation.closed
conversation.reopened
```

### 11. Mensajes

Flujo envio agente:

```txt
POST /conversations/:id/messages
  validate permission
  validate conversation state
  persist message as queued
  enqueue whatsapp.outbound
  return 202
```

Processor saliente:

```txt
WhatsAppOutboundProcessor
  load message
  build provider payload
  send to Meta
  update provider_message_id
  update status
  audit send
```

Estados:

```txt
queued
sent
delivered
read
failed
```

### 12. Contactos

Reglas:

- Identificacion primaria por telefono y tenant.
- Documento debe almacenarse hasheado/enmascarado.
- Validacion de identidad requerida para datos sensibles.
- Historial unifica conversaciones, tickets y datos transaccionales autorizados.

Servicios:

```txt
ContactsService.upsertByPhone()
IdentityVerificationService.verify()
CustomerHistoryService.getHistory()
```

### 13. Tickets

Reglas:

- Reclamos de pago crean ticket de prioridad alta.
- Tickets deben registrar timeline.
- Cada cambio de estado debe auditarse.
- SLA se calcula por categoria, prioridad y horario.

Eventos:

```txt
ticket.created
ticket.assigned
ticket.status_changed
ticket.comment_added
ticket.resolved
ticket.closed
```

### 14. Plantillas

Reglas:

- Solo plantillas aprobadas pueden usarse fuera de ventana WhatsApp.
- Variables deben validarse antes del envio.
- Estado debe sincronizarse con Meta.

Servicios:

```txt
TemplatesService
MetaTemplateService
TemplateVariableValidator
```

### 15. Campanas

Flujo:

```txt
create campaign
validate approved template
resolve audience
validate opt-in
schedule jobs
dispatch with rate limits
track statuses
aggregate metrics
```

Colas:

```txt
campaign.dispatch
whatsapp.outbound
campaign.metrics
```

Reglas:

- No enviar a contactos sin opt-in.
- Aplicar limites por tenant y por proveedor.
- Permitir pausa y cancelacion.

### 16. Comprobantes, Facturas, Apuestas, Premios Y Pagos

Cada modulo debe usar puertos/adaptadores para evitar acoplamiento con APIs internas.

Puerto ejemplo:

```ts
export interface ReceiptsPort {
  findRecentByContact(input: { tenantId: string; contactId: string }): Promise<Receipt[]>;
  getDownloadUrl(input: { tenantId: string; receiptId: string }): Promise<string>;
}
```

Servicios:

```txt
ReceiptsService
InvoicesService
BetsService
PaymentsService
PrizesService
ClaimsService
```

Reglas:

- Consultas sensibles requieren identidad validada.
- Consultas sensibles requieren permiso.
- Toda consulta sensible se audita.
- Si falla API interna, crear evento de integracion y responder degradado.

### 17. Auditoria

Implementacion:

- Interceptor para acciones HTTP.
- Servicio explicito para eventos de dominio.
- Cola `audit.write` para persistencia asincrona.
- Redaccion de secretos y datos sensibles.

Eventos obligatorios:

```txt
auth.login
conversation.assigned
message.sent
contact.sensitive_viewed
balance.queried
bet.history_queried
receipt.resent
invoice.resent
payment.claim_created
ticket.closed
role.updated
integration.updated
campaign.launched
ai.decision_made
```

### 18. Integraciones Externas

Patron:

```txt
Domain Service -> Port -> Adapter -> External API
```

Adaptadores:

```txt
MetaWhatsAppAdapter
BettingCoreAdapter
BillingAdapter
PaymentsAdapter
PrizesAdapter
UsersAdapter
AiProviderAdapter
StorageAdapter
```

Controles:

- Timeout por integracion.
- Retry con backoff.
- Circuit breaker.
- Normalizacion de errores.
- Logs sin secretos.
- Health check.

Error canonico:

```ts
type IntegrationError = {
  provider: string;
  operation: string;
  statusCode?: number;
  code: string;
  retryable: boolean;
  message: string;
};
```

### 19. Colas Para Envio De Mensajes

Tecnologia: BullMQ sobre Redis.

Colas:

```txt
whatsapp.inbound
whatsapp.outbound
whatsapp.status
ai.classification
ai.response
campaign.dispatch
ticket.sla
audit.write
integration.sync
dead-letter
```

Configuracion recomendada:

```txt
attempts: 3 a 5
backoff: exponential
removeOnComplete: true con retencion corta
removeOnFail: false
jobId: idempotency key
```

Processor outbound:

```txt
load queued message
validate tenant limits
validate WhatsApp window/template
send via Meta
update status
publish websocket event
audit
```

### 20. Manejo De Errores

#### 20.1 Taxonomia

```txt
ValidationError -> 400
UnauthorizedError -> 401
ForbiddenError -> 403
NotFoundError -> 404
ConflictError -> 409
BusinessRuleError -> 422
RateLimitError -> 429
IntegrationUnavailableError -> 503
UnexpectedError -> 500
```

#### 20.2 Formato De Error

```json
{
  "error": {
    "code": "business_rule_violation",
    "message": "La identidad del cliente debe estar validada",
    "details": {
      "required": "strong_identity"
    },
    "requestId": "req_123"
  }
}
```

#### 20.3 Filtros Globales

```txt
DomainExceptionFilter
HttpExceptionFilter
IntegrationExceptionFilter
UnexpectedExceptionFilter
```

Reglas:

- No exponer stack trace en produccion.
- No exponer secretos.
- Todo error inesperado debe loguearse con correlation ID.
- Errores de integracion deben registrar evento.
- Errores retryable deben ir a cola si aplica.

### 21. Middleware / Interceptors

Globales:

```txt
Helmet
CORS restrictivo
Compression
CorrelationIdInterceptor
ResponseEnvelopeInterceptor
AuditInterceptor
TenantGuard
RateLimitGuard
ValidationPipe
ExceptionFilters
```

Contexto de request:

```ts
type RequestContext = {
  requestId: string;
  tenantId?: string;
  userId?: string;
  permissions: string[];
  ipAddress?: string;
  userAgent?: string;
};
```

### 22. Realtime

Usar WebSocket Gateway en NestJS para inbox.

Eventos:

```txt
message.created
message.status_updated
conversation.updated
ticket.created
ticket.updated
agent.assigned
sla.warning
integration.degraded
```

Canales:

```txt
tenant:{tenantId}
conversation:{conversationId}
user:{userId}
queue:{queueId}
```

### 23. Testing Backend

Pruebas unitarias:

- Servicios de dominio.
- State machines.
- Guardrails IA.
- Validadores.

Pruebas de integracion:

- Controllers con Supertest.
- Repositorios con PostgreSQL Testcontainers.
- Colas con Redis Testcontainers.
- Webhook de Meta con firma valida/invalida.

Pruebas E2E:

- WhatsApp inbound -> IA -> ticket.
- Agente responde -> cola outbound -> status delivered.
- Reclamo pago -> ticket prioridad alta -> auditoria.
- Consulta saldo sin identidad -> 422.

### 24. Secuencia Critica: Mensaje Entrante WhatsApp

```txt
Meta
  -> MetaWebhookController
  -> WhatsAppSignatureGuard
  -> MetaWebhookService.storeRawEvent()
  -> IdempotencyService.check()
  -> Queue whatsapp.inbound
  -> 200 OK

WhatsAppInboundProcessor
  -> WhatsAppEventNormalizer
  -> ContactsService.upsertByPhone()
  -> ConversationsService.openOrReuse()
  -> MessagesService.createInbound()
  -> AiOrchestratorService.classify()
  -> DecisionEngine
     -> auto reply: enqueue whatsapp.outbound
     -> human handoff: ConversationsService.markWaitingAgent()
     -> ticket: TicketsService.create()
  -> AuditService.record()
  -> RealtimeGateway.emit()
```

### 25. Secuencia Critica: Respuesta De Agente

```txt
Frontend
  -> POST /conversations/:id/messages
  -> JwtAuthGuard
  -> PermissionsGuard(conversations.reply)
  -> ConversationsService.validateWritable()
  -> MessagesService.createOutboundQueued()
  -> Queue whatsapp.outbound
  -> 202 Accepted

WhatsAppOutboundProcessor
  -> MetaWhatsAppAdapter.sendMessage()
  -> MessagesService.markSent()
  -> AuditService.record(message.sent)
  -> RealtimeGateway.emit(message.status_updated)
```

### 26. Prioridad De Implementacion

Fase 1:

```txt
AuthModule
TenantsModule
UsersModule
RolesPermissionsModule
WhatsAppModule
ContactsModule
ConversationsModule
MessagesModule
TicketsModule
AuditModule
QueuesModule
```

Fase 2:

```txt
AiModule
TemplatesModule
CampaignsModule
IntegrationsModule
TransactionalModules
FilesModule
ReportsModule
RealtimeGateway
```

Fase 3:

```txt
SLA avanzado
RAG
Campanas masivas
Circuit breakers avanzados
Billing SaaS
Multi-region
Particionado de tablas
```
