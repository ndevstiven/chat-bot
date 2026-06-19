# Estrategia DevOps, Infraestructura Y Monitoreo

## Plataforma SaaS de atencion al cliente con WhatsApp, IA, PostgreSQL, Redis y almacenamiento de archivos

### 1. Objetivo

Definir la estrategia de infraestructura, despliegue, operacion y monitoreo para una aplicacion SaaS multi-tenant de atencion al cliente, integrada con WhatsApp Business API, motor de IA, PostgreSQL, Redis, colas y almacenamiento de archivos.

La estrategia debe garantizar despliegues controlados, observabilidad, escalabilidad, alta disponibilidad, seguridad de secretos, backups y recuperacion ante desastres.

### 2. Ambientes

#### 2.1 Development

Uso:

- Desarrollo integrado.
- Pruebas funcionales tempranas.
- Validacion de features.
- Datos sinteticos.

Caracteristicas:

```txt
Infraestructura reducida.
Base de datos independiente.
Redis compartido solo si no hay datos sensibles.
Mocks para Meta y APIs internas.
Logs detallados.
Sin datos reales.
```

#### 2.2 Staging

Uso:

- Preproduccion.
- Pruebas E2E.
- Pruebas de carga controladas.
- Validacion con sandbox Meta.
- Validacion con APIs internas sandbox.

Caracteristicas:

```txt
Infraestructura similar a produccion.
Datos anonimizados o sinteticos.
CI/CD completo.
Monitoreo activo.
Feature flags.
Pruebas de rollback.
```

#### 2.3 Production

Uso:

- Operacion real.
- Clientes reales.
- Datos sensibles.

Caracteristicas:

```txt
Alta disponibilidad.
Backups activos.
Secret Manager.
WAF/API Gateway.
Monitoreo 24/7.
Alertas.
Logs centralizados.
Politicas de retencion.
DR definido.
```

### 3. Arquitectura De Infraestructura

```txt
Internet
  |
  v
CDN / WAF
  |
  v
Load Balancer / API Gateway
  |
  +-----------------------------+
  |                             |
  v                             v
Frontend Hosting                Backend Containers
                                  |
           +----------------------+----------------------+
           |                      |                      |
           v                      v                      v
        API Service          Webhook Service          Worker Services
           |                      |                      |
           +----------------------+----------------------+
                                  |
             +--------------------+----------------------+
             |                    |                      |
             v                    v                      v
       PostgreSQL Managed       Redis Managed        Object Storage
             |
             v
       Backups / Replicas

Observability
  Logs + Metrics + Traces + Alerts
```

### 4. Docker

#### 4.1 Principios

- Imagen por aplicacion.
- Multi-stage builds.
- Usuario no root.
- Variables por entorno.
- Healthchecks.
- Imagenes reproducibles.
- No incluir secretos en imagen.

#### 4.2 Servicios

```txt
web
api
worker-whatsapp-inbound
worker-whatsapp-outbound
worker-ai
worker-campaigns
worker-audit
postgres local
redis local
```

#### 4.3 Dockerfile API Recomendado

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
COPY apps/api/package*.json apps/api/
COPY packages/shared/package*.json packages/shared/
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build --workspace=@avyro/api

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/node_modules ./node_modules
USER app
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

#### 4.4 Docker Compose Local

Servicios minimos:

```txt
postgres
redis
api
web
worker
```

El repositorio ya incluye `docker-compose.yml` para PostgreSQL y Redis. Debe evolucionar para levantar API, Web y Workers cuando los Dockerfiles esten listos.

### 5. CI/CD

#### 5.1 Pipeline General

```txt
Pull Request
  -> install
  -> lint
  -> typecheck
  -> unit tests
  -> integration tests
  -> build
  -> security scan
  -> dependency audit
  -> docker build
  -> container scan

Merge main
  -> build artifacts
  -> push images
  -> deploy development
  -> smoke tests

Release candidate
  -> deploy staging
  -> e2e tests
  -> load smoke
  -> approval
  -> deploy production
  -> production smoke
```

#### 5.2 Estrategia De Branches

```txt
main: produccion
develop: integracion continua
feature/*: desarrollo
hotfix/*: correcciones urgentes
release/*: estabilizacion
```

Alternativa recomendada para equipos maduros:

```txt
Trunk-based development + feature flags
```

#### 5.3 Gates Obligatorios

- Typecheck sin errores.
- Tests P0 exitosos.
- Build exitoso.
- Sin vulnerabilidades criticas o altas.
- Migraciones validadas.
- Approval manual para produccion.

### 6. Infraestructura Cloud

#### 6.1 AWS Referencia

```txt
CloudFront
AWS WAF
Application Load Balancer
ECS Fargate o EKS
RDS PostgreSQL Multi-AZ
ElastiCache Redis
S3
SQS opcional si se reemplaza BullMQ
Secrets Manager
CloudWatch
OpenTelemetry Collector
ECR
Route 53
ACM
```

#### 6.2 Azure Referencia

```txt
Azure Front Door
WAF
Azure Container Apps o AKS
Azure Database for PostgreSQL Flexible Server
Azure Cache for Redis
Blob Storage
Service Bus opcional
Key Vault
Application Insights
Container Registry
```

#### 6.3 GCP Referencia

```txt
Cloud CDN
Cloud Armor
Cloud Run o GKE
Cloud SQL PostgreSQL
Memorystore Redis
Cloud Storage
Pub/Sub opcional
Secret Manager
Cloud Monitoring
Artifact Registry
```

#### 6.4 Recomendacion MVP

Para MVP:

```txt
Container Apps / ECS Fargate / Cloud Run
PostgreSQL administrado
Redis administrado
Object Storage administrado
Secret Manager
Managed logs/metrics
```

Evitar Kubernetes si el equipo no necesita aun su complejidad operacional.

### 7. Variables De Entorno

#### 7.1 Convencion

```txt
APP_ENV
NODE_ENV
API_PORT
WEB_PORT
PUBLIC_WEB_URL
PUBLIC_API_URL
DATABASE_URL
REDIS_URL
JWT_ISSUER
JWT_AUDIENCE
JWT_ACCESS_TTL_SECONDS
META_GRAPH_VERSION
OBJECT_STORAGE_BUCKET
OTEL_EXPORTER_OTLP_ENDPOINT
LOG_LEVEL
```

#### 7.2 Variables Por Servicio

API:

```txt
DATABASE_URL
REDIS_URL
JWT_PUBLIC_KEY
JWT_PRIVATE_KEY_REF
META_APP_SECRET_REF
STORAGE_BUCKET
AI_PROVIDER
```

Workers:

```txt
DATABASE_URL
REDIS_URL
QUEUE_PREFIX
WORKER_CONCURRENCY
META_ACCESS_TOKEN_REF
AI_API_KEY_REF
```

Web:

```txt
NEXT_PUBLIC_API_URL
NEXT_PUBLIC_WS_URL
NEXT_PUBLIC_APP_ENV
```

Regla: variables `NEXT_PUBLIC_*` nunca deben contener secretos.

### 8. Secretos

#### 8.1 Secretos Criticos

```txt
JWT private keys
Meta access tokens
Meta app secrets
Meta verify tokens
DB credentials
Redis credentials
AI provider API keys
Storage access keys
Client integration secrets
SMTP credentials
Encryption keys
```

#### 8.2 Gestion

- Usar Secret Manager cloud.
- No guardar secretos en `.env` productivo versionado.
- Rotar secretos periodicamente.
- Separar secretos por ambiente.
- Acceso minimo por servicio.
- Auditar lectura de secretos.
- Usar workload identity cuando sea posible.

#### 8.3 Rotacion

Frecuencia sugerida:

```txt
Meta tokens: segun politica o maximo 90 dias si aplica.
Client secrets: 90 a 180 dias.
JWT keys: 180 a 365 dias con key rotation.
DB credentials: 90 a 180 dias.
AI keys: 90 dias.
```

### 9. Backups

#### 9.1 PostgreSQL

Politica MVP:

```txt
Backups automaticos diarios.
PITR habilitado.
Retencion 7 a 30 dias.
Snapshot antes de migraciones.
Prueba de restauracion mensual.
```

Politica productiva avanzada:

```txt
PITR 35 dias.
Snapshots semanales retenidos 3 meses.
Snapshots mensuales retenidos 1 ano si cumplimiento lo exige.
```

#### 9.2 Object Storage

Controles:

- Versioning.
- Lifecycle policies.
- Replicacion opcional.
- Retencion por tipo documental.
- Cifrado.

#### 9.3 Redis

Redis debe tratarse como cache/cola, no fuente unica de verdad.

Para BullMQ:

- Persistencia AOF/RDB segun criticidad.
- DLQ monitoreada.
- Reprocesamiento posible desde eventos persistidos en DB.

### 10. Monitoreo

#### 10.1 Metricas Tecnicas

API:

```txt
request_count
request_duration_p95
request_error_rate
active_connections
```

Webhooks:

```txt
webhook_received_count
webhook_signature_failures
webhook_processing_latency
webhook_duplicate_count
```

Workers:

```txt
jobs_processed
jobs_failed
job_duration_p95
queue_depth
retry_count
dead_letter_count
```

DB:

```txt
connections
cpu
memory
slow_queries
locks
replication_lag
storage_usage
```

Redis:

```txt
memory_usage
connected_clients
evictions
queue_depth
latency
```

IA:

```txt
classification_latency
llm_error_rate
tokens_input
tokens_output
guardrail_blocks
human_handoff_rate
```

### 11. Logs

#### 11.1 Formato

Logs estructurados JSON:

```json
{
  "level": "info",
  "timestamp": "2026-05-14T10:00:00Z",
  "service": "api",
  "environment": "production",
  "tenantId": "uuid",
  "requestId": "uuid",
  "correlationId": "uuid",
  "message": "conversation message sent",
  "metadata": {}
}
```

#### 11.2 Reglas

- No loguear secretos.
- Redactar PII.
- Incluir correlation ID.
- Separar logs de aplicacion, seguridad y auditoria.
- Retencion por ambiente.

#### 11.3 Herramientas

Opciones:

```txt
CloudWatch / Azure Monitor / GCP Logging
Grafana Loki
Elastic/OpenSearch
Datadog
New Relic
```

### 12. Trazabilidad

Usar OpenTelemetry.

Trazas criticas:

```txt
Webhook Meta -> Queue -> Worker -> IA -> API interna -> WhatsApp outbound
Frontend -> API -> DB
Campaign scheduler -> Queue -> Meta send -> status webhook
```

Propagar:

```txt
trace_id
span_id
correlation_id
tenant_id
conversation_id
```

### 13. Alertas

#### 13.1 P0 Criticas

- API caida.
- Webhook 5xx sostenido.
- Firma webhook fallando masivamente.
- DB no disponible.
- Redis no disponible.
- DLQ creciendo.
- Error rate > 5% por 5 minutos.
- Latencia webhook p95 > 2s.
- Fallo masivo envio WhatsApp.
- Incidente de seguridad detectado.

#### 13.2 P1 Altas

- Cola outbound acumulada.
- Integracion interna degradada.
- IA con error rate alto.
- Campana con fallos elevados.
- DB storage > 80%.
- Redis memory > 80%.
- Backups fallidos.

#### 13.3 P2 Medias

- Aumento de handoff humano.
- Aumento de tickets por integracion.
- Latencia reportes alta.
- Consumo IA superior al esperado.

#### 13.4 Canales

```txt
Slack/Teams
Email
PagerDuty/Opsgenie
SMS para P0
```

### 14. Escalabilidad

#### 14.1 Componentes Escalables Horizontalmente

```txt
api-service
webhook-service
worker-whatsapp-inbound
worker-whatsapp-outbound
worker-ai
worker-campaigns
worker-audit
frontend
```

#### 14.2 Autoscaling

API:

```txt
CPU > 70%
Memory > 75%
Request latency p95
```

Workers:

```txt
queue_depth
job_latency
jobs_per_second
```

Campanas:

```txt
rate limit por tenant
quota Meta
ventanas de envio
```

#### 14.3 Base De Datos

Escalabilidad:

- Indices por tenant.
- Read replicas para reportes.
- Particionado futuro para mensajes/auditoria.
- Pooling de conexiones.
- Consultas pesadas asincronas.

### 15. Alta Disponibilidad

#### 15.1 MVP Productivo

```txt
2+ instancias API.
2+ instancias webhook.
2+ workers por cola critica.
PostgreSQL managed con backups.
Redis managed.
Object storage managed.
Load balancer.
Health checks.
```

#### 15.2 Produccion Robusta

```txt
Multi-AZ para DB.
Redis HA.
Containers en multiples zonas.
Object storage con alta durabilidad.
Read replicas.
Failover probado.
Blue/green deployments.
```

### 16. Recuperacion Ante Desastres

#### 16.1 Objetivos

MVP sugerido:

```txt
RPO: 1 hora.
RTO: 4 horas.
```

Produccion madura:

```txt
RPO: 15 minutos.
RTO: 1 hora.
```

#### 16.2 Escenarios

- Perdida de DB.
- Corrupcion de datos.
- Region cloud no disponible.
- Secretos comprometidos.
- Redis/colas perdidas.
- Object storage inaccesible.
- Despliegue defectuoso.

#### 16.3 Plan DR

```txt
1. Declarar incidente.
2. Congelar despliegues.
3. Evaluar impacto.
4. Restaurar DB desde PITR/snapshot.
5. Reapuntar servicios.
6. Reprocesar eventos desde tabla de eventos si aplica.
7. Validar smoke tests.
8. Comunicar estado.
9. Postmortem.
```

#### 16.4 Pruebas DR

Frecuencia:

```txt
Trimestral para staging.
Semestral para produccion o segun cumplimiento.
```

### 17. Estrategia De Despliegue

#### 17.1 Desarrollo

- Deploy automatico desde `develop`.
- Datos sinteticos.
- Feature flags abiertos.

#### 17.2 Staging

- Deploy automatico desde release candidate.
- E2E obligatorio.
- Migraciones validadas.
- Prueba rollback.

#### 17.3 Produccion

- Deploy con aprobacion manual.
- Ventana controlada.
- Blue/green o rolling.
- Feature flags para activar funcionalidad.
- Smoke tests post deploy.

#### 17.4 Migraciones

Reglas:

- Backward compatible.
- No borrar columnas en el mismo release.
- Expand-contract.
- Snapshot previo si es cambio riesgoso.
- Rollback definido.

### 18. Runbooks

Runbooks obligatorios:

```txt
Webhook Meta fallando.
Cola outbound acumulada.
DB alta latencia.
Redis no disponible.
Fallo envio WhatsApp.
Proveedor IA caido.
API interna del cliente caida.
Campana con alto fallo.
Restauracion DB.
Rotacion secreto Meta.
Rollback release.
```

### 19. Checklist Go-Live DevOps

- Ambientes creados.
- DNS configurado.
- TLS activo.
- WAF activo.
- API Gateway/Load balancer activo.
- Secretos cargados.
- DB migrada.
- Redis disponible.
- Object storage privado.
- Backups habilitados.
- Monitoreo activo.
- Alertas configuradas.
- Logs centralizados.
- Tracing activo.
- CI/CD funcionando.
- Rollback probado.
- Smoke tests definidos.
- Runbooks publicados.

### 20. Criterios De Aceptacion

- Dev, staging y produccion estan separados.
- Ningun secreto esta versionado.
- La aplicacion puede desplegarse por pipeline.
- El backend y workers escalan horizontalmente.
- PostgreSQL tiene backups y restauracion probada.
- Redis tiene estrategia de persistencia/recuperacion.
- Object storage esta cifrado y privado.
- Webhooks Meta tienen monitoreo y alertas.
- Logs tienen correlation ID y no exponen PII sensible.
- Alertas P0 notifican al canal correcto.
- Existe plan DR con RPO/RTO definidos.
- Produccion soporta rollback controlado.
