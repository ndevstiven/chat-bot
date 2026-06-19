# Diseno De APIs

## Plataforma SaaS omnicanal con IA para atencion al cliente

### 1. Objetivo

Definir los contratos HTTP principales de la plataforma para frontend web, webhooks, IA, agentes humanos, administracion SaaS e integraciones con sistemas internos del cliente.

La API debe ser:

- Multi-tenant.
- Segura.
- Auditable.
- Versionada.
- Idempotente donde aplique.
- Compatible con procesamiento asincrono.

### 2. Convenciones Generales

#### 2.1 Versionado

```txt
/api/v1
```

#### 2.2 Formato De Respuesta Exitosa

```json
{
  "data": {},
  "meta": {
    "requestId": "req_123",
    "timestamp": "2026-05-14T10:00:00Z"
  }
}
```

#### 2.3 Formato De Error

```json
{
  "error": {
    "code": "validation_error",
    "message": "Payload invalido",
    "details": {},
    "requestId": "req_123"
  }
}
```

#### 2.4 Headers Requeridos

```txt
Authorization: Bearer <access_token>
X-Tenant-Id: <tenant_uuid>
X-Request-Id: <request_id>
Idempotency-Key: <key> opcional segun endpoint
```

#### 2.5 Codigos HTTP

```txt
200 OK
201 Created
202 Accepted
204 No Content
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
422 Unprocessable Entity
429 Too Many Requests
500 Internal Server Error
503 Service Unavailable
```

### 3. Autenticacion

#### POST /api/v1/auth/login

Inicia sesion.

Request:

```json
{
  "email": "admin@empresa.com",
  "password": "secret"
}
```

Response:

```json
{
  "data": {
    "accessToken": "jwt",
    "refreshToken": "jwt",
    "expiresIn": 900,
    "user": {
      "id": "uuid",
      "email": "admin@empresa.com",
      "fullName": "Admin Empresa"
    }
  }
}
```

#### POST /api/v1/auth/refresh

Renueva token.

#### POST /api/v1/auth/logout

Cierra sesion e invalida refresh token.

#### GET /api/v1/auth/me

Retorna usuario autenticado, tenant activo, roles y permisos.

### 4. Tenants

#### GET /api/v1/tenants

Lista tenants. Solo superadmin SaaS.

#### POST /api/v1/tenants

Crea empresa cliente.

Request:

```json
{
  "name": "Operador Demo",
  "legalName": "Operador Demo SAS",
  "taxId": "900000000",
  "timezone": "America/Bogota"
}
```

#### GET /api/v1/tenants/{tenantId}

Detalle de tenant.

#### PATCH /api/v1/tenants/{tenantId}

Actualiza configuracion general.

### 5. Usuarios, Roles Y Permisos

#### GET /api/v1/users

Lista usuarios del tenant.

Query params:

```txt
status
role
search
page
limit
```

#### POST /api/v1/users

Crea usuario.

```json
{
  "email": "agente@empresa.com",
  "fullName": "Agente Uno",
  "roles": ["agent"]
}
```

#### PATCH /api/v1/users/{userId}

Actualiza usuario.

#### POST /api/v1/users/{userId}/disable

Desactiva usuario.

#### GET /api/v1/roles

Lista roles.

#### POST /api/v1/roles

Crea rol.

#### PUT /api/v1/roles/{roleId}/permissions

Actualiza permisos de un rol.

### 6. Webhooks WhatsApp

#### GET /api/v1/webhooks/meta/whatsapp

Verificacion de webhook de Meta.

Query params enviados por Meta:

```txt
hub.mode
hub.verify_token
hub.challenge
```

Response:

```txt
hub.challenge
```

#### POST /api/v1/webhooks/meta/whatsapp

Recibe eventos de Meta.

Headers:

```txt
X-Hub-Signature-256
```

Reglas:

- Validar firma.
- Registrar evento crudo.
- Aplicar idempotencia.
- Responder rapido.
- Publicar evento a cola.

Response:

```json
{
  "data": {
    "accepted": true
  }
}
```

#### POST /api/v1/webhooks/meta/whatsapp/test

Endpoint solo para ambientes no productivos. Simula mensaje entrante.

Request:

```json
{
  "from": "573001112233",
  "text": "no me llego el comprobante",
  "providerMessageId": "wamid.demo.1"
}
```

### 7. Conversaciones

#### GET /api/v1/conversations

Lista conversaciones del inbox.

Query params:

```txt
status
assignedUserId
queueId
channel
priority
intent
tag
search
from
to
page
limit
```

Response:

```json
{
  "data": [
    {
      "id": "uuid",
      "contact": {
        "id": "uuid",
        "fullName": "Cliente Demo",
        "phone": "573001112233"
      },
      "status": "open",
      "priority": "medium",
      "assignedUserId": "uuid",
      "lastMessageAt": "2026-05-14T10:00:00Z",
      "lastMessagePreview": "no me llego el comprobante"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### GET /api/v1/conversations/{conversationId}

Detalle de conversacion con mensajes.

#### POST /api/v1/conversations/{conversationId}/messages

Envia mensaje desde agente o sistema.

Request:

```json
{
  "type": "text",
  "body": "Hola, estoy revisando tu caso."
}
```

#### POST /api/v1/conversations/{conversationId}/assign

Asigna conversacion.

```json
{
  "userId": "uuid",
  "reason": "Asignacion manual por supervisor"
}
```

#### POST /api/v1/conversations/{conversationId}/transfer

Transfiere conversacion a otro agente o cola.

#### POST /api/v1/conversations/{conversationId}/close

Cierra conversacion.

```json
{
  "resolution": "Comprobante reenviado",
  "closeTicketIds": ["uuid"]
}
```

#### POST /api/v1/conversations/{conversationId}/reopen

Reabre conversacion.

#### POST /api/v1/conversations/{conversationId}/tags

Agrega etiqueta.

#### DELETE /api/v1/conversations/{conversationId}/tags/{tagId}

Elimina etiqueta.

### 8. Mensajes

#### GET /api/v1/messages/{messageId}

Detalle de mensaje.

#### GET /api/v1/conversations/{conversationId}/messages

Lista mensajes paginados.

Query:

```txt
before
after
limit
```

#### POST /api/v1/messages/{messageId}/retry

Reintenta envio fallido.

#### GET /api/v1/messages/{messageId}/attachments/{attachmentId}/download-url

Genera URL firmada para descargar adjunto.

### 9. Contactos

#### GET /api/v1/contacts

Lista contactos.

Query:

```txt
search
phone
document
verified
segment
page
limit
```

#### POST /api/v1/contacts

Crea contacto.

```json
{
  "primaryPhone": "573001112233",
  "fullName": "Cliente Demo",
  "documentType": "CC",
  "documentNumber": "123456789"
}
```

#### GET /api/v1/contacts/{contactId}

Detalle del contacto.

#### PATCH /api/v1/contacts/{contactId}

Actualiza contacto.

#### GET /api/v1/contacts/{contactId}/history

Historial consolidado.

Response:

```json
{
  "data": {
    "conversations": [],
    "tickets": [],
    "bets": [],
    "payments": [],
    "prizes": []
  }
}
```

#### POST /api/v1/contacts/{contactId}/verify-identity

Valida identidad.

Request:

```json
{
  "method": "document",
  "documentType": "CC",
  "documentNumber": "123456789"
}
```

### 10. Tickets

#### GET /api/v1/tickets

Lista tickets.

Query:

```txt
status
priority
categoryId
assignedUserId
contactId
conversationId
sla
page
limit
```

#### POST /api/v1/tickets

Crea ticket.

```json
{
  "contactId": "uuid",
  "conversationId": "uuid",
  "categoryId": "uuid",
  "intent": "payment_claim",
  "title": "Reclamo de pago",
  "description": "Cliente reporta pago no recibido",
  "priority": "high"
}
```

#### GET /api/v1/tickets/{ticketId}

Detalle de ticket.

#### PATCH /api/v1/tickets/{ticketId}

Actualiza ticket.

#### POST /api/v1/tickets/{ticketId}/assign

Asigna ticket.

#### POST /api/v1/tickets/{ticketId}/comment

Agrega comentario.

#### POST /api/v1/tickets/{ticketId}/resolve

Resuelve ticket.

```json
{
  "resolution": "Pago validado y notificado al cliente"
}
```

#### POST /api/v1/tickets/{ticketId}/close

Cierra ticket.

### 11. IA

#### POST /api/v1/ai/classify

Clasifica un mensaje.

```json
{
  "conversationId": "uuid",
  "message": "quiero consultar mi saldo"
}
```

Response:

```json
{
  "data": {
    "intent": "balance_query",
    "confidence": 0.91,
    "requiresIdentity": "strong",
    "requiresHuman": false
  }
}
```

#### POST /api/v1/ai/suggest-reply

Genera respuesta sugerida para agente.

#### POST /api/v1/ai/execute-flow

Ejecuta flujo IA.

```json
{
  "conversationId": "uuid",
  "messageId": "uuid",
  "intent": "missing_receipt"
}
```

#### GET /api/v1/ai/flows

Lista flujos.

#### POST /api/v1/ai/flows

Crea flujo.

#### PATCH /api/v1/ai/flows/{flowId}

Actualiza flujo.

#### POST /api/v1/ai/flows/{flowId}/publish

Publica flujo.

#### GET /api/v1/ai/runs/{runId}

Detalle de ejecucion.

### 12. Base De Conocimiento

#### GET /api/v1/knowledge-base/documents

Lista documentos.

#### POST /api/v1/knowledge-base/documents

Carga documento.

Content-Type:

```txt
multipart/form-data
```

#### POST /api/v1/knowledge-base/documents/{documentId}/index

Procesa documento para busqueda/RAG.

#### DELETE /api/v1/knowledge-base/documents/{documentId}

Elimina documento.

### 13. Operacion Transaccional

Estos endpoints consultan APIs internas o cache transaccional segun configuracion del tenant.

#### GET /api/v1/customers/{contactId}/balance

Consulta saldo.

Permiso requerido:

```txt
customers.balance.read
```

Reglas:

- Requiere identidad validada.
- Audita consulta.

#### GET /api/v1/customers/{contactId}/bets

Consulta apuestas recientes.

Query:

```txt
from
to
limit
status
```

#### GET /api/v1/customers/{contactId}/receipts

Consulta comprobantes.

#### POST /api/v1/customers/{contactId}/receipts/{receiptId}/resend

Reenvia comprobante.

#### GET /api/v1/customers/{contactId}/invoices

Consulta facturas.

#### POST /api/v1/customers/{contactId}/invoices/{invoiceId}/resend

Reenvia factura.

#### GET /api/v1/customers/{contactId}/payments

Consulta pagos.

#### POST /api/v1/customers/{contactId}/payments/claims

Crea reclamo de pago.

```json
{
  "paymentId": "uuid",
  "description": "No recibi el pago",
  "evidenceAttachmentIds": ["uuid"]
}
```

#### GET /api/v1/customers/{contactId}/prizes

Consulta premios pendientes.

### 14. Plantillas WhatsApp

#### GET /api/v1/whatsapp/templates

Lista plantillas.

#### POST /api/v1/whatsapp/templates

Crea plantilla local y opcionalmente la envia a Meta.

```json
{
  "name": "recordatorio_pago",
  "category": "UTILITY",
  "language": "es",
  "body": "Hola {{1}}, tu solicitud {{2}} esta en proceso."
}
```

#### POST /api/v1/whatsapp/templates/{templateId}/submit

Envia plantilla para aprobacion.

#### GET /api/v1/whatsapp/templates/{templateId}/sync-status

Sincroniza estado desde Meta.

### 15. Campanas

#### GET /api/v1/campaigns

Lista campanas.

#### POST /api/v1/campaigns

Crea campana.

```json
{
  "name": "Recordatorio premios pendientes",
  "templateId": "uuid",
  "segmentDefinition": {
    "hasPendingPrize": true
  },
  "scheduledAt": "2026-05-15T14:00:00Z"
}
```

#### GET /api/v1/campaigns/{campaignId}

Detalle.

#### POST /api/v1/campaigns/{campaignId}/schedule

Programa campana.

#### POST /api/v1/campaigns/{campaignId}/pause

Pausa campana.

#### POST /api/v1/campaigns/{campaignId}/cancel

Cancela campana.

#### GET /api/v1/campaigns/{campaignId}/metrics

Metricas de envio, entrega, lectura y error.

### 16. Integraciones

#### GET /api/v1/integrations

Lista integraciones.

#### POST /api/v1/integrations

Crea integracion.

```json
{
  "type": "betting_core",
  "name": "Core Apuestas Principal",
  "baseUrl": "https://core.cliente.com/api",
  "timeoutMs": 5000
}
```

#### PATCH /api/v1/integrations/{integrationId}

Actualiza integracion.

#### PUT /api/v1/integrations/{integrationId}/credentials

Guarda credenciales cifradas.

```json
{
  "credentials": {
    "clientId": "value",
    "clientSecret": "value"
  }
}
```

#### POST /api/v1/integrations/{integrationId}/test

Prueba conectividad.

#### GET /api/v1/integrations/{integrationId}/events

Lista eventos de integracion.

### 17. Reportes

#### GET /api/v1/reports/operations

KPIs operativos.

Query:

```txt
from
to
channel
```

Response:

```json
{
  "data": {
    "openConversations": 10,
    "ticketsOpen": 5,
    "averageFirstResponseSeconds": 45,
    "averageResolutionSeconds": 900,
    "automationRate": 0.62
  }
}
```

#### GET /api/v1/reports/agents

Metricas por agente.

#### GET /api/v1/reports/tickets

Metricas de tickets.

#### GET /api/v1/reports/campaigns

Metricas de campanas.

#### GET /api/v1/reports/ai

Metricas de IA.

### 18. Auditoria

#### GET /api/v1/audit-logs

Consulta auditoria.

Query:

```txt
actorUserId
action
entityType
entityId
from
to
page
limit
```

Reglas:

- Solo roles autorizados.
- No exponer secretos.
- Enmascarar datos sensibles en metadata.

#### GET /api/v1/audit-logs/{auditLogId}

Detalle de evento.

### 19. Archivos

#### POST /api/v1/files

Sube archivo.

Content-Type:

```txt
multipart/form-data
```

Response:

```json
{
  "data": {
    "id": "uuid",
    "storageKey": "tenant/uuid/file.pdf",
    "mimeType": "application/pdf",
    "sizeBytes": 100000
  }
}
```

#### GET /api/v1/files/{fileId}/download-url

Genera URL firmada.

#### DELETE /api/v1/files/{fileId}

Elimina archivo si las reglas de retencion lo permiten.

### 20. WebSockets / Tiempo Real

Endpoint:

```txt
wss://api.example.com/ws
```

Autenticacion:

```txt
Authorization: Bearer <token>
X-Tenant-Id: <tenant_uuid>
```

Eventos servidor -> cliente:

```txt
conversation.created
conversation.updated
message.created
message.status_updated
ticket.created
ticket.updated
agent.assigned
sla.warning
sla.breached
campaign.metrics_updated
```

Evento ejemplo:

```json
{
  "type": "message.created",
  "tenantId": "uuid",
  "payload": {
    "conversationId": "uuid",
    "messageId": "uuid"
  },
  "createdAt": "2026-05-14T10:00:00Z"
}
```

### 21. Permisos Por Endpoint

Ejemplos:

```txt
GET /conversations -> conversations.read
POST /conversations/{id}/messages -> conversations.reply
POST /conversations/{id}/assign -> conversations.assign
GET /customers/{id}/balance -> customers.balance.read
GET /customers/{id}/bets -> customers.bets.read
POST /campaigns -> campaigns.create
GET /audit-logs -> audit.read
PUT /integrations/{id}/credentials -> integrations.credentials.manage
```

### 22. Idempotencia

Endpoints que deben soportar `Idempotency-Key`:

```txt
POST /webhooks/meta/whatsapp
POST /conversations/{id}/messages
POST /tickets
POST /campaigns/{id}/schedule
POST /customers/{id}/receipts/{receiptId}/resend
POST /customers/{id}/invoices/{invoiceId}/resend
POST /customers/{id}/payments/claims
```

Respuesta ante duplicado:

```txt
200 OK con la respuesta original si ya fue procesado.
409 Conflict si la misma llave se uso con payload diferente.
```

### 23. Rate Limits

Sugerencia inicial:

```txt
Frontend API: 300 req/min por usuario.
Webhooks: 3000 req/min por tenant.
Envio WhatsApp: segun limite de Meta y plan del tenant.
IA: limite por plan y presupuesto.
Reportes pesados: 30 req/min por usuario.
```

### 24. Contratos De Integracion Interna

El middleware debe normalizar cualquier API interna a contratos canonicos.

#### Balance Canonico

```json
{
  "contactId": "uuid",
  "availableBalance": 150000.0,
  "currency": "COP",
  "updatedAt": "2026-05-14T10:00:00Z"
}
```

#### Apuesta Canonica

```json
{
  "externalId": "BET-123",
  "amount": 10000.0,
  "status": "settled",
  "gameType": "lottery",
  "placedAt": "2026-05-14T09:00:00Z"
}
```

#### Premio Canonico

```json
{
  "externalId": "PRIZE-123",
  "amount": 50000.0,
  "status": "pending",
  "awardedAt": "2026-05-14T09:30:00Z",
  "expiresAt": "2026-06-14T09:30:00Z"
}
```

### 25. Criterios Tecnicos De Aceptacion

- Toda API de negocio valida `tenant_id`.
- Toda API protegida valida JWT y permisos.
- Las APIs sensibles generan auditoria.
- Los webhooks validan firma en produccion.
- Las operaciones repetibles soportan idempotencia.
- Los errores retornan formato estandar.
- Las respuestas paginadas incluyen metadata.
- Las credenciales nunca se retornan en texto plano.
- Las consultas de saldo, apuestas, pagos y premios requieren identidad validada.
- Los endpoints de integracion tienen timeout y manejo de error controlado.
