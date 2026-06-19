# Plan De Proyecto

## Plataforma web SaaS de atencion al cliente con IA, WhatsApp Business API e integracion con juegos de suerte y azar

### 1. Objetivo Del Proyecto

Desarrollar una plataforma web SaaS multi-tenant para atencion al cliente omnicanal, inicialmente integrada con Meta WhatsApp Business API, motor de IA conversacional y sistemas internos de empresas de juegos de suerte y azar para consultar usuarios, saldos, apuestas, comprobantes, facturas, pagos y premios.

El objetivo del MVP es validar una vertical completa:

```txt
Cliente escribe por WhatsApp
  -> IA detecta intencion
  -> Sistema valida identidad
  -> Sistema consulta API interna
  -> IA resuelve o escala
  -> Agente atiende si aplica
  -> Caso queda auditado
```

### 2. Alcance Del MVP

Incluye:

- SaaS multi-tenant basico.
- Autenticacion.
- Roles basicos.
- Integracion WhatsApp Cloud API.
- Webhook de mensajes.
- Inbox de conversaciones.
- Chat agente-cliente.
- Motor IA basico para clasificacion y flujos.
- Contactos.
- Tickets.
- Flujo completo "No me llego el comprobante".
- Flujo factura no recibida.
- Consulta de premios.
- Consulta de pagos.
- Auditoria basica.
- Integraciones con APIs internas via adaptadores.
- Dashboard operativo inicial.
- QA automatizado minimo.
- Despliegue en staging y produccion.

No incluye en MVP:

- Marketplace de integraciones.
- BI avanzado.
- App movil.
- Voz.
- Multi-region.
- Facturacion SaaS automatizada avanzada.
- Constructor visual completo de flujos IA, salvo version basica.

### 3. Metodologia Scrum

#### 3.1 Cadencia

```txt
Sprint duration: 2 semanas
Daily: 15 minutos
Planning: inicio de sprint
Refinement: 1 o 2 sesiones por sprint
Review: final de sprint
Retrospective: final de sprint
Release demo: cada sprint
```

#### 3.2 Artefactos

- Product Backlog.
- Sprint Backlog.
- Definition of Ready.
- Definition of Done.
- Roadmap.
- Incremento desplegable.
- Burndown/Burnup.
- Registro de riesgos.

#### 3.3 Definition Of Ready

Una historia esta lista si:

- Tiene objetivo claro.
- Tiene criterios de aceptacion.
- Tiene dependencias identificadas.
- Tiene datos de prueba definidos.
- Tiene impacto UX/API/DB entendido.
- Esta estimada.
- No tiene bloqueos criticos.

#### 3.4 Definition Of Done

Una historia esta terminada si:

- Codigo implementado.
- Code review aprobado.
- Tests unitarios/integracion aplican.
- Criterios de aceptacion pasan.
- No rompe typecheck/build.
- Logs y errores controlados.
- Seguridad/permisos aplicados.
- Documentacion actualizada si aplica.
- Desplegada en ambiente QA/staging.

### 4. Equipo Necesario

#### Equipo MVP Recomendado

| Rol | Cantidad | Dedicacion |
|---|---:|---:|
| Product Owner | 1 | 50-100% |
| Project Manager / Scrum Master | 1 | 50% |
| Arquitecto / Tech Lead | 1 | 100% |
| Backend Developer | 2 | 100% |
| Frontend Developer | 2 | 100% |
| AI Engineer | 1 | 100% |
| QA Engineer | 1 | 100% |
| DevOps Engineer | 1 | 50% |
| UX/UI Designer | 1 | 50% |
| DBA / Data Engineer | 1 | 25-50% |
| Especialista Meta WhatsApp | 1 | 25% |
| Analista funcional | 1 | 50% |

#### Responsabilidades

Product Owner:

- Priorizar backlog.
- Validar valor de negocio.
- Aceptar historias.
- Gestionar stakeholders.

Project Manager / Scrum Master:

- Gestionar cronograma.
- Remover bloqueos.
- Controlar riesgos.
- Facilitar Scrum.

Arquitecto / Tech Lead:

- Definir arquitectura.
- Revisar decisiones tecnicas.
- Asegurar calidad y escalabilidad.

Backend:

- APIs.
- Webhooks.
- Integraciones.
- Seguridad.
- Colas.
- Persistencia.

Frontend:

- Dashboard.
- Inbox.
- Chat.
- Modulos operativos.
- Estados UI.

AI Engineer:

- Clasificacion de intenciones.
- Flujos IA.
- Guardrails.
- RAG.
- Prompts.

QA:

- Plan de pruebas.
- Automatizacion.
- Pruebas E2E.
- Regresion.

DevOps:

- CI/CD.
- Infraestructura.
- Observabilidad.
- Despliegues.

UX/UI:

- Wireframes.
- Design system.
- Prototipos.
- Usabilidad del agente.

### 5. Fases Del Proyecto

#### Fase 0: Descubrimiento Y Planeacion

Duracion estimada: 2 semanas.

Objetivos:

- Alinear alcance.
- Validar procesos de negocio.
- Identificar APIs internas.
- Confirmar requisitos Meta.
- Diseñar arquitectura y UX inicial.

Entregables:

- Documento de requisitos.
- Arquitectura tecnica.
- UX/UI blueprint.
- Contratos API preliminares.
- Backlog MVP.
- Plan QA.
- Plan de proyecto.
- Matriz de riesgos.

Hito:

```txt
H0: Scope MVP aprobado
```

#### Fase 1: Fundacion Tecnica

Duracion estimada: 2 sprints, 4 semanas.

Objetivos:

- Crear monorepo.
- Configurar backend, frontend, DB, Redis.
- Implementar autenticacion base.
- Implementar tenant isolation.
- Configurar CI/CD.
- Crear layout frontend base.

Entregables:

- API base.
- Frontend shell.
- Modelo DB inicial.
- Docker local.
- Pipeline CI.
- Ambientes dev/staging.
- Modulo usuarios/roles inicial.

Hito:

```txt
H1: Plataforma base desplegada en staging
```

#### Fase 2: WhatsApp + Conversaciones

Duracion estimada: 2 sprints, 4 semanas.

Objetivos:

- Integrar Meta WhatsApp Cloud API.
- Implementar webhook real.
- Procesar mensajes entrantes.
- Enviar mensajes salientes.
- Implementar inbox.
- Implementar chat agente.
- Implementar estados de mensaje.

Entregables:

- Webhook GET/POST.
- Validacion de firma.
- Colas inbound/outbound.
- Adaptador Meta.
- Inbox funcional.
- WebSocket/SSE inicial.
- Auditoria tecnica de mensajes.

Hito:

```txt
H2: Cliente escribe por WhatsApp y agente responde desde plataforma
```

#### Fase 3: IA Conversacional + Tickets

Duracion estimada: 2 sprints, 4 semanas.

Objetivos:

- Clasificar intenciones.
- Implementar decision engine.
- Implementar guardrails.
- Crear tickets automaticos.
- Escalar a humano.
- Generar resumen para agente.

Entregables:

- Motor IA basico.
- Prompts versionados.
- Clasificador de intenciones.
- Flujos: comprobante, factura, premios, asesor.
- Modulo tickets.
- Auditoria IA.

Hito:

```txt
H3: IA clasifica y resuelve o escala casos basicos
```

#### Fase 4: Integraciones De Negocio

Duracion estimada: 3 sprints, 6 semanas.

Objetivos:

- Integrar APIs internas.
- Validar identidad.
- Consultar apuestas.
- Consultar comprobantes/facturas.
- Consultar premios/pagos.
- Implementar reenvio de documentos.

Entregables:

- Adaptador usuarios/OTP.
- Adaptador apuestas.
- Adaptador comprobantes.
- Adaptador facturacion.
- Adaptador pagos/premios.
- Flujo completo "No me llego el comprobante".
- Flujo factura no recibida.
- Flujo premios pendientes.
- Flujo estado de pago.

Hito:

```txt
H4: Vertical transaccional completa funcionando en staging
```

#### Fase 5: Campanas, Plantillas Y Reportes

Duracion estimada: 2 sprints, 4 semanas.

Objetivos:

- Gestionar plantillas WhatsApp.
- Crear campanas.
- Segmentar audiencias.
- Enviar campanas por cola.
- Mostrar reportes operativos.

Entregables:

- Modulo plantillas.
- Modulo campanas.
- Audiencias basicas.
- Metricas de campanas.
- Dashboard operativo.
- Reportes agentes/tickets/IA.

Hito:

```txt
H5: Campanas y reportes operativos disponibles
```

#### Fase 6: Hardening, QA Y Go-Live

Duracion estimada: 2 sprints, 4 semanas.

Objetivos:

- Pruebas E2E.
- Pruebas de carga.
- Seguridad.
- Observabilidad.
- Runbooks.
- Preparar produccion.

Entregables:

- Suite regresion.
- Reporte QA.
- Pruebas carga.
- Monitoreo y alertas.
- Runbook operativo.
- Plan rollback.
- Produccion configurada.

Hito:

```txt
H6: Go-Live MVP
```

### 6. Duracion Estimada

Estimacion total MVP:

```txt
Fase 0: 2 semanas
Fase 1: 4 semanas
Fase 2: 4 semanas
Fase 3: 4 semanas
Fase 4: 6 semanas
Fase 5: 4 semanas
Fase 6: 4 semanas
Total: 28 semanas aproximadas
```

Version acelerada con mayor equipo y alcance recortado:

```txt
16 a 20 semanas
```

Version conservadora con integraciones complejas:

```txt
28 a 36 semanas
```

### 7. Cronograma Por Sprints

| Sprint | Duracion | Objetivo | Entregables |
|---|---:|---|---|
| Sprint 0 | 2 semanas | Descubrimiento | Requisitos, arquitectura, backlog |
| Sprint 1 | 2 semanas | Setup tecnico | Monorepo, DB, API base, frontend shell |
| Sprint 2 | 2 semanas | Seguridad base | Auth, tenants, roles, CI/CD |
| Sprint 3 | 2 semanas | WhatsApp inbound | Webhook, firma, colas, mensajes entrantes |
| Sprint 4 | 2 semanas | Inbox y outbound | Chat, envio mensajes, estados |
| Sprint 5 | 2 semanas | IA basica | Clasificador, prompts, guardrails |
| Sprint 6 | 2 semanas | Tickets y handoff | Tickets, asignacion, escalamiento |
| Sprint 7 | 2 semanas | Identidad y apuestas | OTP, usuarios, apuestas |
| Sprint 8 | 2 semanas | Comprobantes | Obtener y reenviar comprobantes |
| Sprint 9 | 2 semanas | Facturas, premios, pagos | Flujos transaccionales |
| Sprint 10 | 2 semanas | Plantillas | Gestion y envio plantillas |
| Sprint 11 | 2 semanas | Campanas | Audiencias, programacion, metricas |
| Sprint 12 | 2 semanas | Reportes | Dashboard y KPIs |
| Sprint 13 | 2 semanas | QA hardening | E2E, carga, seguridad |
| Sprint 14 | 2 semanas | Go-live | Produccion, monitoreo, rollback |

### 8. Entregables Principales

Producto:

- Web app SaaS.
- Inbox omnicanal.
- Dashboard operativo.
- Modulo tickets.
- Modulo contactos.
- Modulo plantillas.
- Modulo campanas.
- Modulos transaccionales.
- Motor IA.

Tecnicos:

- Backend API.
- Webhooks Meta.
- Adaptadores APIs internas.
- Modelo PostgreSQL.
- Redis/colas.
- CI/CD.
- Observabilidad.
- Documentacion API.

Gestion:

- Roadmap.
- Backlog.
- Plan QA.
- Matriz de riesgos.
- Manual operativo.
- Runbook despliegue.

### 9. Dependencias

Dependencias del cliente:

- Acceso a Meta Business Manager.
- WABA y numero WhatsApp.
- App Meta configurada.
- Tokens y permisos.
- APIs internas documentadas.
- Ambientes sandbox.
- Datos de prueba.
- Reglas de negocio de apuestas/pagos/premios.
- Politicas legales y privacidad.
- Definicion de roles operativos.

Dependencias tecnicas:

- Infraestructura cloud.
- PostgreSQL.
- Redis.
- Object storage.
- Secret manager.
- Dominio y certificados.
- Proveedor IA.
- Servicio de correo.

Dependencias organizacionales:

- Disponibilidad de stakeholders.
- Validacion legal/compliance.
- Equipo de soporte del cliente.
- Equipo de integraciones del cliente.

### 10. Riesgos

| Riesgo | Impacto | Probabilidad | Mitigacion |
|---|---:|---:|---|
| APIs internas no disponibles | Alto | Media | Mocks tempranos, contrato API, ambiente sandbox |
| Cambios en politica Meta | Alto | Media | Abstraccion de canal, monitoreo docs Meta |
| IA responde datos sensibles | Alto | Media | Guardrails, tests negativos, auditoria |
| Integraciones lentas | Medio | Alta | Timeouts, colas, circuit breaker |
| Scope creep | Alto | Alta | MVP cerrado, control de cambios |
| Falta de datos de prueba | Medio | Media | Dataset sintetico y anonimizado |
| Demora aprobacion WhatsApp | Alto | Media | Iniciar configuracion en Sprint 0 |
| Seguridad multi-tenant defectuosa | Alto | Baja | Tests IDOR, TenantGuard, code review |
| Campanas sin opt-in | Alto | Media | Regla obligatoria, pruebas QA |
| Bajo rendimiento en picos | Medio | Media | Pruebas carga, autoscaling |

### 11. Hitos

```txt
H0: Scope MVP aprobado
H1: Plataforma base en staging
H2: WhatsApp inbound/outbound funcional
H3: IA clasifica y escala
H4: Flujo comprobante completo
H5: Campanas y reportes disponibles
H6: QA aprobado
H7: Go-live MVP
H8: Primer cliente piloto operando
```

### 12. Roadmap

#### MVP

```txt
WhatsApp
Inbox
IA basica
Tickets
Contactos
Comprobantes
Facturas
Premios
Pagos
Auditoria
Reportes basicos
```

#### Release 2

```txt
Campanas avanzadas
Audiencias
Plantillas robustas
Base de conocimiento RAG
Flujos IA configurables
SLA avanzado
Encuestas CSAT/NPS
```

#### Release 3

```txt
Omnicanalidad adicional
BI avanzado
Marketplace de integraciones
Facturacion SaaS automatizada
White-label
Analitica predictiva
```

#### Release 4

```txt
Multi-region
Alta disponibilidad avanzada
App movil agentes
Automatizaciones complejas
Voice bot
```

### 13. Plan De Despliegue

#### 13.1 Ambientes

```txt
local
development
staging
production
```

#### 13.2 Pipeline

```txt
commit
  -> lint
  -> typecheck
  -> unit tests
  -> integration tests
  -> build
  -> security scan
  -> container build
  -> deploy dev
  -> deploy staging
  -> e2e tests
  -> approval
  -> deploy production
  -> smoke tests
```

#### 13.3 Estrategia De Release

MVP:

- Blue/green o rolling deployment.
- Migraciones backward-compatible.
- Feature flags para IA, campanas e integraciones.
- Rollback documentado.

#### 13.4 Checklist Go-Live

- Dominio productivo configurado.
- Certificados TLS activos.
- App Meta en modo Live.
- Webhook productivo verificado.
- Tokens en Secret Manager.
- Backups activos.
- Monitoreo activo.
- Alertas configuradas.
- Logs centralizados.
- DLQ monitoreada.
- Plan rollback aprobado.
- QA sign-off.
- PO sign-off.
- Runbook soporte listo.

#### 13.5 Smoke Tests Produccion

- Login admin.
- Health API.
- Health DB.
- Health Redis.
- Webhook verification.
- Envio WhatsApp sandbox/controlado.
- Recepcion mensaje controlado.
- Consulta reporte dashboard.
- Auditoria registra evento.

### 14. Control De Cambios

Todo cambio de alcance debe registrar:

```txt
descripcion
motivo
impacto en tiempo
impacto en costo
impacto tecnico
impacto QA
decision PO
```

Cambios que afectan MVP deben aprobarse en comite de producto.

### 15. Indicadores De Exito

Producto:

- Reduccion de tiempo de primera respuesta.
- Porcentaje de conversaciones resueltas por IA.
- Reduccion de tickets manuales repetitivos.
- CSAT.
- SLA cumplido.

Tecnicos:

- Disponibilidad.
- Latencia webhook.
- Error rate.
- Tiempo de procesamiento de colas.
- Fallos de integraciones.

Negocio:

- Clientes atendidos por dia.
- Casos de comprobantes resueltos automaticamente.
- Campanas entregadas.
- Reclamos escalados correctamente.

### 16. Definicion De MVP

El MVP se considera completo cuando:

- Un cliente puede escribir por WhatsApp.
- El sistema recibe y registra el mensaje.
- La IA clasifica al menos estas intenciones:
  - comprobante.
  - factura.
  - premios.
  - pagos.
  - asesor.
- El sistema valida identidad.
- El sistema consulta APIs internas para al menos un flujo transaccional completo.
- El sistema reenvia un comprobante por WhatsApp.
- El agente puede tomar la conversacion desde inbox.
- Se puede crear y cerrar ticket.
- Todo queda auditado.
- El dashboard muestra metricas basicas.
- El sistema esta desplegado en produccion para piloto controlado.
