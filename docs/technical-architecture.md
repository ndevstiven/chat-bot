# Arquitectura Tecnica

## Plataforma web SaaS omnicanal con IA para atencion al cliente

### 1. Vision General

La plataforma se disena como un SaaS multi-tenant, modular, escalable y orientado a eventos. Su canal principal inicial es WhatsApp Business API, pero la arquitectura debe permitir incorporar otros canales como webchat, email, SMS, Instagram, Messenger o voz.

El sistema combina atencion automatizada por IA, atencion humana, gestion de conversaciones, tickets, integraciones con APIs internas del cliente, auditoria y reportes operativos.

### 2. Diagrama Logico En Texto

```txt
Cliente final
  |
  | WhatsApp
  v
Meta WhatsApp Business API
  |
  | Webhooks / Send API
  v
API Gateway / WAF / Rate Limiter
  |
  v
Webhook Service
  |
  | valida firma, normaliza evento, aplica idempotencia
  v
Message Queue
  |
  +-------------------------+
  |                         |
  v                         v
Conversation Worker         Message Status Worker
  |                         |
  v                         v
Conversation Service        Delivery Tracking Service
  |
  v
AI Orchestrator
  |
  +-------------------------+--------------------------+
  |                         |                          |
  v                         v                          v
LLM Provider            Rules Engine              Knowledge Base / RAG
  |
  v
Decision Engine
  |
  +-------------------------+--------------------------+
  |                         |                          |
  v                         v                          v
Auto Reply Worker       Human Handoff Service      Ticket Service
  |                         |                          |
  v                         v                          v
WhatsApp Send API       Agent Inbox / WebSocket    Ticket Queue

Admin / Agent Web App
  |
  v
Backend API
  |
  +-------------------------+--------------------------+
  |                         |                          |
  v                         v                          v
PostgreSQL              Redis                      Object Storage
  |
  v
Audit Log / Reporting / Monitoring

Backend API
  |
  v
Integration Middleware
  |
  +-------------------------+--------------------------+
  |                         |                          |
  v                         v                          v
Core Apuestas           Facturacion                Pagos / Premios / Usuarios
```

### 3. Capas Del Sistema

#### 3.1 Capa De Presentacion

Responsable de la experiencia web para agentes, supervisores, administradores y superadministradores SaaS.

Componentes:

- Web app administrativa.
- Inbox de conversaciones.
- Dashboard operativo.
- Gestion de tickets.
- Gestion de contactos.
- Gestion de campanas.
- Constructor de flujos IA.
- Reportes.
- Configuracion de integraciones, roles y permisos.

#### 3.2 Capa De API

Expone contratos HTTP y WebSocket para frontend, integraciones y servicios internos.

Responsabilidades:

- Autenticacion y autorizacion.
- Validacion de entrada.
- Orquestacion de casos de uso.
- Control multi-tenant.
- Respuestas sincronas al frontend.
- Publicacion de eventos asincronos.

#### 3.3 Capa De Dominio

Contiene las reglas de negocio independientes de infraestructura.

Dominios principales:

- Conversaciones.
- Mensajes.
- Contactos.
- Tickets.
- IA.
- Campanas.
- Plantillas.
- Integraciones.
- Auditoria.
- Usuarios y permisos.
- Facturacion SaaS.

#### 3.4 Capa De Integracion

Abstrae APIs externas e internas.

Integraciones:

- Meta WhatsApp Business API.
- APIs internas de apuestas.
- Sistema de usuarios o identidad.
- Facturacion.
- Pagos.
- Premios.
- Pasarelas.
- Proveedor IA.
- Almacenamiento de archivos.

#### 3.5 Capa De Datos

Persistencia transaccional, cache, bus de eventos, busquedas y almacenamiento de adjuntos.

Componentes:

- PostgreSQL.
- Redis.
- Cola de mensajes.
- Object storage.
- Busqueda opcional con OpenSearch.

### 4. Frontend

#### 4.1 Tecnologia Recomendada

Opciones viables:

- Next.js con React para SaaS moderno y SSR parcial.
- Angular si el equipo empresarial ya tiene estandar corporativo.

Para este proyecto se recomienda Next.js por velocidad de desarrollo, composicion de UI, server components y facilidad de despliegue cloud.

#### 4.2 Modulos Frontend

```txt
apps/web
  app/
    login/
    dashboard/
    inbox/
    tickets/
    contacts/
    campaigns/
    templates/
    ai-flows/
    reports/
    integrations/
    settings/
  components/
    layout/
    inbox/
    tickets/
    forms/
    charts/
    permissions/
  lib/
    api-client.ts
    auth.ts
    realtime.ts
    formatters.ts
```

#### 4.3 Caracteristicas Clave

- Inbox en tiempo real mediante WebSocket o Server-Sent Events.
- Panel lateral con perfil del cliente y datos transaccionales autorizados.
- Acciones rapidas para crear ticket, transferir, cerrar o escalar.
- Sugerencias de respuesta generadas por IA.
- Indicadores de SLA y prioridad.
- Filtros por agente, estado, cola, etiqueta, intencion y tenant.
- Diseno responsive para operacion en escritorio y supervision en tablet.

### 5. Backend

#### 5.1 Tecnologia Recomendada

Opciones:

- NestJS si se busca modularidad fuerte en TypeScript.
- Spring Boot si el cliente opera principalmente en ecosistema Java.
- .NET si el cliente tiene estandar Microsoft.

Para una implementacion SaaS flexible se recomienda NestJS o Express modular con TypeScript, evolucionando hacia modulos de dominio separados.

#### 5.2 Servicios Backend

```txt
api-service
  Autenticacion, usuarios, roles, frontend API

webhook-service
  Recepcion de eventos de WhatsApp y otros canales

conversation-service
  Conversaciones, mensajes, asignaciones, estados

ai-orchestrator-service
  Intenciones, prompts, RAG, decision de respuesta

ticket-service
  Tickets, SLA, estados, categorias

campaign-service
  Campanas, plantillas, envios programados

integration-service
  APIs internas del cliente y adaptadores externos

audit-service
  Auditoria de acciones y eventos sensibles

reporting-service
  Agregaciones, metricas, KPIs

notification-service
  Envio saliente por WhatsApp, email o SMS
```

#### 5.3 Estilo Arquitectonico

Inicialmente se recomienda un modular monolith bien separado por dominios. Cuando existan volumen, equipo y necesidad operacional, se pueden extraer servicios independientes.

Razon:

- Reduce complejidad inicial.
- Evita distribucion prematura.
- Permite consistencia transaccional.
- Facilita refactor hacia microservicios.

### 6. Motor De IA

#### 6.1 Componentes

```txt
AI Orchestrator
  |
  +-- Intent Classifier
  +-- Entity Extractor
  +-- Policy Guardrails
  +-- Flow Engine
  +-- Prompt Builder
  +-- RAG Retriever
  +-- Decision Engine
  +-- Human Handoff Evaluator
```

#### 6.2 Responsabilidades

- Clasificar intencion del mensaje.
- Extraer entidades como documento, fecha, numero de comprobante o tipo de reclamo.
- Determinar si se requiere validacion de identidad.
- Consultar base de conocimiento.
- Construir respuesta contextual.
- Decidir si responde, pregunta datos faltantes, crea ticket o escala.
- Registrar trazabilidad de la decision.

#### 6.3 Guardrails

- No revelar datos sensibles sin validacion de identidad.
- No aprobar pagos.
- No modificar datos personales.
- No cerrar reclamos monetarios automaticamente.
- No inventar informacion transaccional.
- Escalar si la confianza es baja.
- Escalar si el cliente lo solicita.
- Escalar si hay error en API interna.

#### 6.4 Memoria Y Contexto

- Contexto corto: ultimos mensajes de la conversacion.
- Contexto de cliente: datos permitidos segun rol y validacion.
- Contexto documental: base de conocimiento vectorizada.
- Contexto operacional: tickets abiertos, SLA, estado de escalamiento.

### 7. Middleware E Integraciones

#### 7.1 Integration Middleware

Capa responsable de aislar al core de la plataforma de las particularidades de cada cliente.

Funciones:

- Transformacion de contratos.
- Normalizacion de errores.
- Retries.
- Circuit breakers.
- Timeouts.
- Mapeo de codigos externos.
- Logs de integracion.
- Cifrado de credenciales.

#### 7.2 Adaptadores

```txt
adapters/
  whatsapp-meta.adapter
  betting-core.adapter
  billing.adapter
  payments.adapter
  prizes.adapter
  users.adapter
  storage.adapter
  ai-provider.adapter
```

#### 7.3 Patron Recomendado

Usar puertos y adaptadores:

```txt
Dominio -> Puerto -> Adaptador -> API externa
```

Esto permite cambiar proveedor o cliente sin reescribir reglas de negocio.

### 8. Base De Datos

#### 8.1 Motor Principal

PostgreSQL.

Justificacion:

- Soporte transaccional fuerte.
- JSONB para metadata de eventos.
- Indices compuestos por tenant.
- Row Level Security opcional.
- Buen soporte para reporting operacional.

#### 8.2 Entidades Principales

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
whatsapp_templates
campaigns
campaign_recipients
ai_flows
ai_flow_runs
integrations
integration_events
receipts
invoices
bets
payments
prizes
audit_logs
usage_counters
subscriptions
```

#### 8.3 Multi-Tenant

Reglas:

- Toda tabla de negocio debe tener `tenant_id`.
- Indices compuestos por `tenant_id`.
- Validacion de tenant en capa API y repositorio.
- Opcional: Row Level Security para defensa adicional.
- Backups con capacidad de restauracion por tenant si el negocio lo exige.

#### 8.4 Datos Sensibles

Datos a proteger:

- Documento.
- Telefono.
- Saldo.
- Apuestas.
- Premios.
- Pagos.
- Facturas.
- Comprobantes.
- Evidencias.

Controles:

- Enmascaramiento por rol.
- Cifrado de campos criticos si aplica.
- Auditoria de lectura.
- Retencion configurable.

### 9. Colas Y Procesamiento Asincrono

#### 9.1 Tecnologia

Opciones:

- Redis + BullMQ para MVP.
- RabbitMQ para mayor control de routing.
- AWS SQS/SNS o GCP Pub/Sub para cloud managed.
- Kafka si se requiere alto volumen analitico/event streaming.

#### 9.2 Colas Recomendadas

```txt
whatsapp.inbound
whatsapp.status
whatsapp.outbound
ai.classification
ai.response
ticket.sla
campaign.dispatch
integration.sync
audit.write
reporting.aggregate
dead-letter
```

#### 9.3 Reglas

- Los webhooks deben responder rapido y delegar procesamiento a colas.
- Cada mensaje externo debe procesarse de forma idempotente.
- Los errores recuperables deben reintentarse.
- Los errores definitivos deben ir a dead-letter queue.
- Cada evento debe tener correlation id.

### 10. Almacenamiento De Archivos

#### 10.1 Tecnologia

Object storage compatible con S3.

Opciones:

- AWS S3.
- Azure Blob Storage.
- Google Cloud Storage.
- MinIO para ambientes internos o desarrollo.

#### 10.2 Archivos

- Comprobantes.
- Facturas.
- Imagenes recibidas.
- Audios.
- Documentos.
- Evidencias de reclamo.
- Exportaciones.

#### 10.3 Seguridad De Archivos

- URLs firmadas con expiracion.
- Cifrado en reposo.
- Politicas por tenant.
- Validacion de tipo y tamano.
- Antivirus o escaneo de malware si se aceptan adjuntos.
- Auditoria de descarga.

### 11. Seguridad

#### 11.1 Autenticacion

- OAuth2/OIDC o JWT con refresh token rotativo.
- MFA para administradores.
- Politicas de contrasena.
- Bloqueo por intentos fallidos.

#### 11.2 Autorizacion

- RBAC por tenant.
- Permisos por modulo y accion.
- Permisos especiales para datos sensibles.
- Separacion entre superadmin SaaS y usuarios de tenant.

#### 11.3 Seguridad En APIs

- TLS obligatorio.
- Rate limiting.
- Validacion de payloads.
- Proteccion contra replay.
- Sanitizacion de entradas.
- CORS restrictivo.
- Headers de seguridad.

#### 11.4 Seguridad En Integraciones

- Credenciales cifradas.
- Rotacion de secretos.
- Vault o secret manager.
- Timeouts.
- Circuit breakers.
- Registro de errores sin exponer secretos.

### 12. Auditoria

#### 12.1 Eventos Auditables

- Inicio y cierre de sesion.
- Consulta de saldo.
- Consulta de apuestas.
- Consulta de premios.
- Consulta o reenvio de comprobantes.
- Consulta o reenvio de facturas.
- Creacion y cierre de tickets.
- Cambio de asignacion.
- Cambio de permisos.
- Cambio de configuracion.
- Envio de campanas.
- Decision de IA en casos sensibles.

#### 12.2 Estructura De Auditoria

```txt
audit_logs
  id
  tenant_id
  actor_type
  actor_user_id
  action
  entity_type
  entity_id
  ip_address
  user_agent
  correlation_id
  metadata
  created_at
```

#### 12.3 Reglas

- Auditoria append-only.
- Los usuarios operativos no pueden modificar logs.
- Retencion configurable.
- Exportacion para cumplimiento.
- Correlacion entre webhook, conversacion, ticket y consulta externa.

### 13. Monitoreo Y Observabilidad

#### 13.1 Logs

- Logs estructurados JSON.
- Correlation ID por solicitud.
- Tenant ID en eventos internos.
- Redaccion de datos sensibles.

#### 13.2 Metricas

Metricas tecnicas:

- Latencia API.
- Tasa de errores.
- Webhooks por minuto.
- Tiempo de procesamiento de colas.
- Profundidad de colas.
- Fallos de integraciones.
- Consumo de IA.

Metricas de negocio:

- Conversaciones abiertas.
- Tiempo promedio de primera respuesta.
- Tiempo promedio de resolucion.
- Porcentaje automatizado por IA.
- Tickets por categoria.
- SLA vencidos.
- Campanas enviadas.

#### 13.3 Trazas

Usar OpenTelemetry para trazar:

```txt
Webhook -> Queue -> Worker -> IA -> Integracion interna -> Respuesta WhatsApp
```

#### 13.4 Alertas

- Webhook con errores 5xx.
- Cola acumulada.
- Fallo de envio WhatsApp.
- Integracion interna caida.
- Latencia IA alta.
- SLA tecnico incumplido.
- Alto porcentaje de escalamiento.

### 14. Despliegue Cloud

#### 14.1 Arquitectura Cloud Recomendada

```txt
Internet
  |
  v
CDN / WAF
  |
  +------------------+
  |                  |
  v                  v
Frontend Hosting     API Load Balancer
                     |
                     v
               Container Platform
                     |
      +--------------+----------------+
      |              |                |
      v              v                v
   API Pods      Worker Pods      Webhook Pods
      |
      +--------------+----------------+
                     |
        +------------+-------------+
        |            |             |
        v            v             v
   Managed DB    Managed Redis   Object Storage
```

#### 14.2 Opciones De Plataforma

AWS:

- CloudFront + WAF.
- ECS Fargate o EKS.
- RDS PostgreSQL.
- ElastiCache Redis.
- S3.
- SQS/SNS.
- Secrets Manager.
- CloudWatch.

Azure:

- Front Door + WAF.
- AKS o Container Apps.
- Azure Database for PostgreSQL.
- Azure Cache for Redis.
- Blob Storage.
- Service Bus.
- Key Vault.
- Application Insights.

GCP:

- Cloud CDN + Armor.
- GKE o Cloud Run.
- Cloud SQL PostgreSQL.
- Memorystore.
- Cloud Storage.
- Pub/Sub.
- Secret Manager.
- Cloud Monitoring.

#### 14.3 Ambientes

```txt
local
development
staging
production
```

#### 14.4 Pipeline CI/CD

```txt
lint
typecheck
unit tests
integration tests
build
security scan
container scan
migration check
deploy staging
e2e
manual approval
deploy production
smoke test
```

### 15. Escalabilidad

#### 15.1 Escalabilidad Horizontal

Componentes escalables:

- API.
- Webhook service.
- Workers de IA.
- Workers de envio WhatsApp.
- Workers de campanas.
- Workers de integracion.

#### 15.2 Estrategia Por Carga

Webhooks:

- Responder rapido.
- Procesar asincronicamente.
- Autoescalar por cantidad de eventos.

Campanas:

- Rate limiting por tenant.
- Ventanas de envio.
- Control de cuota.

IA:

- Cache de respuestas seguras.
- Limites por tenant.
- Fallback a humano si proveedor IA falla.

Base de datos:

- Indices por tenant.
- Particionado futuro para mensajes/auditoria.
- Read replicas para reportes.
- Agregaciones asincronas.

#### 15.3 Idempotencia

Cada evento externo debe tener llave idempotente:

```txt
provider
provider_message_id
tenant_id
event_type
```

### 16. Manejo De Webhooks De WhatsApp

#### 16.1 Flujo De Verificacion

```txt
Meta -> GET /whatsapp/webhook
  |
  v
Validar hub.verify_token
  |
  v
Responder hub.challenge
```

#### 16.2 Flujo De Mensaje Entrante

```txt
Meta -> POST /whatsapp/webhook
  |
  v
Validar firma X-Hub-Signature-256
  |
  v
Registrar evento crudo
  |
  v
Verificar idempotencia
  |
  v
Responder 200 rapido a Meta
  |
  v
Publicar evento en cola whatsapp.inbound
  |
  v
Worker normaliza mensaje
  |
  v
Crear/actualizar contacto
  |
  v
Crear/actualizar conversacion
  |
  v
Guardar mensaje
  |
  v
Invocar IA o asignar agente
```

#### 16.3 Flujo De Estado De Mensaje

```txt
Meta -> POST status event
  |
  v
Validar firma
  |
  v
Verificar idempotencia
  |
  v
Actualizar estado: sent, delivered, read, failed
  |
  v
Registrar auditoria tecnica si falla
```

#### 16.4 Reglas Criticas

- Nunca procesar eventos sin validar firma en produccion.
- Responder a Meta antes de ejecutar logica pesada.
- Guardar evento crudo para diagnostico.
- Procesar mensajes de forma idempotente.
- No asumir orden perfecto de eventos.
- Manejar reintentos de Meta sin duplicar casos.
- Asociar cada mensaje a tenant, contacto y conversacion.
- Respetar ventana de 24 horas y politicas de plantillas.

### 17. Decisiones Arquitectonicas Iniciales

| Decision | Recomendacion | Motivo |
|---|---|---|
| Estilo inicial | Modular monolith | Menor complejidad y facil evolucion |
| Base de datos | PostgreSQL | Transaccional, flexible y robusta |
| Cache/colas MVP | Redis + BullMQ | Rapido de implementar |
| Canal inicial | WhatsApp Business API | Canal principal de clientes |
| IA | Orquestador propio + proveedor externo | Control de reglas y trazabilidad |
| Archivos | S3 compatible | Escalable y seguro |
| Observabilidad | OpenTelemetry | Trazas end-to-end |
| Seguridad | RBAC + auditoria + tenant isolation | Necesario para sector regulado |

### 18. Evolucion Recomendada

Fase 1:

- API modular.
- Webhook WhatsApp.
- Inbox.
- IA basica.
- Tickets.
- PostgreSQL.
- Redis.

Fase 2:

- Workers separados.
- Campanas.
- Plantillas.
- Integraciones reales.
- Auditoria avanzada.
- Observabilidad completa.

Fase 3:

- Servicios independientes para IA, campanas e integraciones.
- Read replicas.
- Particionado de mensajes/auditoria.
- Multi-region si el negocio lo exige.
- Marketplace de integraciones.
