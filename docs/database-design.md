# Modelo De Base De Datos

## Plataforma SaaS omnicanal con IA para atencion al cliente

### 1. Objetivo

Definir el modelo de datos relacional base para soportar una plataforma multi-tenant de atencion al cliente con WhatsApp Business API, IA, agentes humanos, tickets, campanas, integraciones con sistemas internos, auditoria y reportes.

El modelo esta pensado para PostgreSQL y debe priorizar:

- Aislamiento por tenant.
- Trazabilidad completa.
- Integridad transaccional.
- Auditoria de datos sensibles.
- Escalabilidad en mensajes, eventos y reportes.
- Integracion con sistemas externos.

### 2. Principios De Modelado

- Toda entidad de negocio debe incluir `tenant_id`.
- Los identificadores internos deben ser UUID.
- Los identificadores externos deben almacenarse sin reemplazar el ID interno.
- Las tablas de alto volumen deben tener indices por `tenant_id` y fecha.
- Los eventos externos deben procesarse con idempotencia.
- Las credenciales no deben almacenarse en texto plano.
- Los logs de auditoria deben ser append-only.
- Los datos sensibles deben ser enmascarables por rol.

### 3. Diagrama Entidad-Relacion En Texto

```txt
tenants
  ├── users
  │     └── user_roles
  │           └── roles
  │                 └── role_permissions
  │                       └── permissions
  ├── whatsapp_accounts
  │     └── whatsapp_templates
  ├── contacts
  │     ├── contact_identities
  │     ├── conversations
  │     │     ├── messages
  │     │     │     └── message_attachments
  │     │     ├── conversation_assignments
  │     │     └── tickets
  │     │           └── ticket_events
  │     ├── receipts
  │     ├── invoices
  │     ├── bets
  │     ├── payments
  │     └── prizes
  ├── campaigns
  │     ├── campaign_recipients
  │     └── campaign_events
  ├── ai_agents
  │     ├── ai_flows
  │     │     ├── ai_flow_nodes
  │     │     └── ai_flow_runs
  │     └── knowledge_base_documents
  │           └── knowledge_base_chunks
  ├── integrations
  │     ├── integration_credentials
  │     └── integration_events
  ├── audit_logs
  ├── usage_counters
  └── subscriptions
```

### 4. Entidades Core SaaS

#### 4.1 tenants

Representa una empresa cliente dentro del SaaS.

Campos:

```txt
id UUID PK
name TEXT
legal_name TEXT
tax_id TEXT
status TEXT
timezone TEXT
default_locale TEXT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Estados sugeridos:

```txt
active
suspended
trial
cancelled
```

Indices:

```txt
idx_tenants_status(status)
```

#### 4.2 tenant_settings

Configuracion parametrizable por tenant.

Campos:

```txt
id UUID PK
tenant_id UUID FK
key TEXT
value JSONB
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Restriccion:

```txt
UNIQUE (tenant_id, key)
```

### 5. Usuarios, Roles Y Permisos

#### 5.1 users

Usuarios internos de la plataforma.

Campos:

```txt
id UUID PK
tenant_id UUID FK nullable para superadmin SaaS
email TEXT
full_name TEXT
password_hash TEXT
mfa_enabled BOOLEAN
status TEXT
last_login_at TIMESTAMPTZ
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Restriccion:

```txt
UNIQUE (tenant_id, email)
```

#### 5.2 roles

Roles configurables por tenant.

Campos:

```txt
id UUID PK
tenant_id UUID FK
name TEXT
description TEXT
is_system BOOLEAN
created_at TIMESTAMPTZ
```

Roles iniciales:

```txt
superadmin
tenant_admin
supervisor
agent
auditor
analyst
```

#### 5.3 permissions

Catalogo global de permisos.

Campos:

```txt
id UUID PK
code TEXT UNIQUE
module TEXT
action TEXT
description TEXT
```

Ejemplos:

```txt
conversations.read
conversations.reply
tickets.assign
contacts.read_sensitive
payments.read
campaigns.create
settings.manage
audit.read
```

#### 5.4 user_roles

Relacion muchos a muchos entre usuarios y roles.

Campos:

```txt
user_id UUID FK
role_id UUID FK
created_at TIMESTAMPTZ
```

PK:

```txt
(user_id, role_id)
```

### 6. WhatsApp Y Canales

#### 6.1 channels

Catalogo de canales soportados.

Campos:

```txt
id UUID PK
tenant_id UUID FK
type TEXT
name TEXT
status TEXT
created_at TIMESTAMPTZ
```

Tipos:

```txt
whatsapp
webchat
email
sms
instagram
messenger
```

#### 6.2 whatsapp_accounts

Cuentas WhatsApp conectadas al tenant.

Campos:

```txt
id UUID PK
tenant_id UUID FK
channel_id UUID FK
waba_id TEXT
phone_number_id TEXT
display_phone TEXT
business_name TEXT
quality_rating TEXT
status TEXT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Restriccion:

```txt
UNIQUE (tenant_id, phone_number_id)
```

#### 6.3 whatsapp_webhook_events

Eventos crudos recibidos desde Meta.

Campos:

```txt
id UUID PK
tenant_id UUID FK
provider_event_id TEXT
event_type TEXT
payload JSONB
signature_valid BOOLEAN
processed_at TIMESTAMPTZ
created_at TIMESTAMPTZ
```

Restriccion:

```txt
UNIQUE (tenant_id, provider_event_id, event_type)
```

#### 6.4 whatsapp_templates

Plantillas WhatsApp.

Campos:

```txt
id UUID PK
tenant_id UUID FK
external_template_id TEXT
name TEXT
category TEXT
language TEXT
status TEXT
body TEXT
variables JSONB
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Estados:

```txt
draft
submitted
approved
rejected
paused
disabled
```

### 7. Contactos Y Clientes

#### 7.1 contacts

Perfil principal del cliente final.

Campos:

```txt
id UUID PK
tenant_id UUID FK
primary_phone TEXT
full_name TEXT
email TEXT
document_type TEXT
document_number_hash TEXT
document_number_masked TEXT
verified BOOLEAN
status TEXT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Nota: almacenar hash y valor enmascarado evita exponer documento completo en consultas comunes.

Indices:

```txt
idx_contacts_tenant_phone(tenant_id, primary_phone)
idx_contacts_tenant_document_hash(tenant_id, document_number_hash)
```

#### 7.2 contact_identities

Identidades externas asociadas a un contacto.

Campos:

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
provider TEXT
external_user_id TEXT
metadata JSONB
created_at TIMESTAMPTZ
```

Ejemplos de proveedor:

```txt
betting_core
billing_system
payments_system
loyalty_system
```

### 8. Conversaciones Y Mensajes

#### 8.1 conversations

Unidad principal de atencion.

Campos:

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
channel_id UUID FK
status TEXT
priority TEXT
assigned_user_id UUID FK nullable
assigned_queue_id UUID FK nullable
last_message_at TIMESTAMPTZ
closed_at TIMESTAMPTZ
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Estados:

```txt
new
open
waiting_agent
pending_customer
pending_external
resolved
closed
```

Indices:

```txt
idx_conversations_tenant_status(tenant_id, status, last_message_at DESC)
idx_conversations_assigned_user(tenant_id, assigned_user_id, status)
idx_conversations_contact(tenant_id, contact_id, created_at DESC)
```

#### 8.2 messages

Mensajes de conversaciones.

Campos:

```txt
id UUID PK
tenant_id UUID FK
conversation_id UUID FK
provider_message_id TEXT
direction TEXT
sender_type TEXT
sender_user_id UUID FK nullable
type TEXT
body TEXT
status TEXT
metadata JSONB
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Direcciones:

```txt
inbound
outbound
internal
system
```

Tipos:

```txt
text
image
document
audio
video
template
interactive
system
```

Restriccion recomendada:

```txt
UNIQUE (tenant_id, provider_message_id)
```

#### 8.3 message_attachments

Adjuntos de mensajes.

Campos:

```txt
id UUID PK
tenant_id UUID FK
message_id UUID FK
storage_key TEXT
file_name TEXT
mime_type TEXT
size_bytes BIGINT
checksum TEXT
created_at TIMESTAMPTZ
```

#### 8.4 conversation_assignments

Historial de asignaciones.

Campos:

```txt
id UUID PK
tenant_id UUID FK
conversation_id UUID FK
from_user_id UUID FK nullable
to_user_id UUID FK nullable
from_queue_id UUID FK nullable
to_queue_id UUID FK nullable
reason TEXT
created_by UUID FK
created_at TIMESTAMPTZ
```

### 9. Tickets

#### 9.1 tickets

Casos formales derivados de conversaciones.

Campos:

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
conversation_id UUID FK nullable
category_id UUID FK
assigned_user_id UUID FK nullable
status TEXT
priority TEXT
intent TEXT
title TEXT
description TEXT
sla_due_at TIMESTAMPTZ
resolved_at TIMESTAMPTZ
closed_at TIMESTAMPTZ
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Estados:

```txt
open
in_progress
waiting_customer
waiting_external
resolved
closed
cancelled
```

#### 9.2 ticket_categories

Categorias configurables.

Campos:

```txt
id UUID PK
tenant_id UUID FK
name TEXT
description TEXT
default_priority TEXT
default_sla_minutes INTEGER
active BOOLEAN
created_at TIMESTAMPTZ
```

#### 9.3 ticket_events

Timeline del ticket.

Campos:

```txt
id UUID PK
tenant_id UUID FK
ticket_id UUID FK
actor_user_id UUID FK nullable
event_type TEXT
from_value TEXT
to_value TEXT
comment TEXT
metadata JSONB
created_at TIMESTAMPTZ
```

### 10. IA Y Automatizacion

#### 10.1 ai_agents

Configuracion de asistentes IA por tenant.

Campos:

```txt
id UUID PK
tenant_id UUID FK
name TEXT
status TEXT
model_provider TEXT
model_name TEXT
temperature NUMERIC(3,2)
system_prompt TEXT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

#### 10.2 ai_flows

Flujos de atencion por intencion.

Campos:

```txt
id UUID PK
tenant_id UUID FK
ai_agent_id UUID FK
name TEXT
intent TEXT
status TEXT
version INTEGER
definition JSONB
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
published_at TIMESTAMPTZ
```

#### 10.3 ai_flow_runs

Ejecuciones de flujos.

Campos:

```txt
id UUID PK
tenant_id UUID FK
ai_flow_id UUID FK nullable
conversation_id UUID FK
message_id UUID FK
intent TEXT
confidence NUMERIC(5,4)
decision TEXT
input JSONB
output JSONB
error TEXT
created_at TIMESTAMPTZ
```

Decisiones:

```txt
auto_reply
ask_identity
ask_more_info
create_ticket
human_handoff
blocked_by_policy
error
```

#### 10.4 knowledge_base_documents

Documentos de conocimiento.

Campos:

```txt
id UUID PK
tenant_id UUID FK
title TEXT
source_type TEXT
storage_key TEXT
status TEXT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

#### 10.5 knowledge_base_chunks

Fragmentos indexables para RAG.

Campos:

```txt
id UUID PK
tenant_id UUID FK
document_id UUID FK
chunk_index INTEGER
content TEXT
embedding VECTOR nullable
metadata JSONB
created_at TIMESTAMPTZ
```

Nota: si se usa `pgvector`, habilitar extension `vector`. Si no, delegar embeddings a un vector DB externo.

### 11. Campanas

#### 11.1 campaigns

Campanas salientes.

Campos:

```txt
id UUID PK
tenant_id UUID FK
template_id UUID FK
name TEXT
status TEXT
segment_definition JSONB
scheduled_at TIMESTAMPTZ
started_at TIMESTAMPTZ
finished_at TIMESTAMPTZ
created_by UUID FK
created_at TIMESTAMPTZ
```

Estados:

```txt
draft
scheduled
running
paused
completed
failed
cancelled
```

#### 11.2 campaign_recipients

Destinatarios de campana.

Campos:

```txt
id UUID PK
tenant_id UUID FK
campaign_id UUID FK
contact_id UUID FK
phone TEXT
status TEXT
provider_message_id TEXT
error TEXT
sent_at TIMESTAMPTZ
delivered_at TIMESTAMPTZ
read_at TIMESTAMPTZ
created_at TIMESTAMPTZ
```

Restriccion:

```txt
UNIQUE (tenant_id, campaign_id, contact_id)
```

### 12. Datos Transaccionales Del Cliente

Estas tablas pueden funcionar como cache operacional o como replica parcial de sistemas externos. La fuente de verdad debe definirse por integracion.

#### 12.1 bets

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
external_id TEXT
amount NUMERIC(14,2)
status TEXT
game_type TEXT
channel TEXT
placed_at TIMESTAMPTZ
metadata JSONB
synced_at TIMESTAMPTZ
```

#### 12.2 receipts

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
external_id TEXT
amount NUMERIC(14,2)
status TEXT
storage_key TEXT nullable
issued_at TIMESTAMPTZ
metadata JSONB
synced_at TIMESTAMPTZ
```

#### 12.3 invoices

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
external_id TEXT
amount NUMERIC(14,2)
status TEXT
invoice_number TEXT
storage_key TEXT nullable
issued_at TIMESTAMPTZ
metadata JSONB
synced_at TIMESTAMPTZ
```

#### 12.4 payments

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
external_id TEXT
amount NUMERIC(14,2)
status TEXT
method TEXT
requested_at TIMESTAMPTZ
paid_at TIMESTAMPTZ nullable
metadata JSONB
synced_at TIMESTAMPTZ
```

#### 12.5 prizes

```txt
id UUID PK
tenant_id UUID FK
contact_id UUID FK
external_id TEXT
amount NUMERIC(14,2)
status TEXT
awarded_at TIMESTAMPTZ
expires_at TIMESTAMPTZ nullable
metadata JSONB
synced_at TIMESTAMPTZ
```

### 13. Integraciones

#### 13.1 integrations

Configuracion de sistemas externos por tenant.

Campos:

```txt
id UUID PK
tenant_id UUID FK
type TEXT
name TEXT
base_url TEXT
status TEXT
timeout_ms INTEGER
retry_policy JSONB
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Tipos:

```txt
whatsapp
betting_core
billing
payments
prizes
users
ai_provider
storage
```

#### 13.2 integration_credentials

Credenciales cifradas.

Campos:

```txt
id UUID PK
tenant_id UUID FK
integration_id UUID FK
secret_name TEXT
encrypted_value TEXT
version INTEGER
created_at TIMESTAMPTZ
rotated_at TIMESTAMPTZ
```

#### 13.3 integration_events

Eventos de consumo de integraciones.

Campos:

```txt
id UUID PK
tenant_id UUID FK
integration_id UUID FK
correlation_id TEXT
operation TEXT
request_metadata JSONB
response_status INTEGER
response_metadata JSONB
duration_ms INTEGER
error TEXT
created_at TIMESTAMPTZ
```

### 14. Auditoria

#### 14.1 audit_logs

Registro append-only de acciones relevantes.

Campos:

```txt
id UUID PK
tenant_id UUID FK
actor_type TEXT
actor_user_id UUID FK nullable
action TEXT
entity_type TEXT
entity_id UUID
ip_address INET nullable
user_agent TEXT nullable
correlation_id TEXT
metadata JSONB
created_at TIMESTAMPTZ
```

Acciones sugeridas:

```txt
auth.login
conversation.assigned
conversation.closed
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
campaign.sent
ai.decision_made
```

Indices:

```txt
idx_audit_tenant_created(tenant_id, created_at DESC)
idx_audit_entity(tenant_id, entity_type, entity_id)
idx_audit_actor(tenant_id, actor_user_id, created_at DESC)
```

### 15. Facturacion SaaS Y Uso

#### 15.1 plans

```txt
id UUID PK
name TEXT
monthly_price NUMERIC(14,2)
limits JSONB
features JSONB
active BOOLEAN
created_at TIMESTAMPTZ
```

#### 15.2 subscriptions

```txt
id UUID PK
tenant_id UUID FK
plan_id UUID FK
status TEXT
current_period_start TIMESTAMPTZ
current_period_end TIMESTAMPTZ
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

#### 15.3 usage_counters

```txt
id UUID PK
tenant_id UUID FK
metric TEXT
period TEXT
quantity BIGINT
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Metricas:

```txt
whatsapp_messages_inbound
whatsapp_messages_outbound
ai_tokens_input
ai_tokens_output
campaign_messages
storage_bytes
agents_active
```

### 16. Indices Recomendados

```sql
CREATE INDEX idx_messages_tenant_conversation_created
ON messages (tenant_id, conversation_id, created_at);

CREATE INDEX idx_messages_provider
ON messages (tenant_id, provider_message_id);

CREATE INDEX idx_conversations_inbox
ON conversations (tenant_id, status, assigned_user_id, last_message_at DESC);

CREATE INDEX idx_tickets_queue
ON tickets (tenant_id, status, priority, sla_due_at);

CREATE INDEX idx_campaign_recipients_status
ON campaign_recipients (tenant_id, campaign_id, status);

CREATE INDEX idx_integration_events_operation
ON integration_events (tenant_id, integration_id, operation, created_at DESC);
```

### 17. Estrategia De Particionado

Tablas candidatas a particionamiento futuro:

- `messages`
- `whatsapp_webhook_events`
- `audit_logs`
- `integration_events`
- `campaign_recipients`

Estrategia recomendada:

```txt
Particionado por rango mensual usando created_at.
Indice local por tenant_id.
Retencion configurable por tenant y regulacion.
```

### 18. Idempotencia

Crear una tabla dedicada para eventos procesados si los proveedores no garantizan unicidad simple.

```txt
idempotency_keys
  id UUID PK
  tenant_id UUID FK
  source TEXT
  key TEXT
  entity_type TEXT
  entity_id UUID
  created_at TIMESTAMPTZ
```

Restriccion:

```txt
UNIQUE (tenant_id, source, key)
```

Uso:

- Webhooks de WhatsApp.
- Estados de mensajes.
- Campanas.
- Consultas asincronas.
- Reintentos de integracion.

### 19. Vistas Operativas

#### 19.1 Vista De Inbox

```txt
conversation_id
tenant_id
contact_name
contact_phone
status
priority
assigned_user
last_message_body
last_message_at
open_ticket_count
sla_due_at
```

#### 19.2 Vista De Reporte Diario

```txt
tenant_id
date
inbound_messages
outbound_messages
new_conversations
closed_conversations
tickets_created
tickets_resolved
ai_auto_replies
human_handoffs
average_first_response_seconds
average_resolution_seconds
```

### 20. Reglas De Retencion

Valores sugeridos parametrizables:

```txt
Mensajes: 24 a 60 meses segun regulacion.
Adjuntos: 12 a 60 meses segun tipo.
Auditoria: minimo 60 meses.
Eventos tecnicos: 3 a 12 meses.
Reportes agregados: indefinido o segun contrato.
```

### 21. Evolucion Del Schema

Recomendaciones:

- Usar migraciones versionadas.
- No modificar columnas sensibles sin plan de backfill.
- Evitar borrar columnas en caliente.
- Usar expand-contract para cambios incompatibles.
- Validar migraciones en staging con copia anonimizada.
- Incluir pruebas de migracion en CI/CD.

### 22. Prioridad De Implementacion

Fase MVP:

```txt
tenants
users
roles
permissions
contacts
conversations
messages
tickets
ticket_events
whatsapp_accounts
whatsapp_webhook_events
ai_flow_runs
audit_logs
integrations
integration_events
```

Fase operativa:

```txt
whatsapp_templates
campaigns
campaign_recipients
ticket_categories
ai_flows
knowledge_base_documents
knowledge_base_chunks
message_attachments
```

Fase SaaS comercial:

```txt
plans
subscriptions
usage_counters
billing_events
tenant_settings
```
