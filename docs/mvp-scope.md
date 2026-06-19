# MVP Definido Por CTO

## Plataforma de atencion al cliente con IA para juegos de suerte y azar

### 1. Objetivo Del MVP

Construir una primera version funcional que demuestre el valor principal del producto:

```txt
Un cliente escribe por WhatsApp "no me llego el comprobante".
La plataforma recibe el mensaje.
La IA detecta la intencion.
El sistema valida identidad.
Consulta apuestas recientes.
Permite ubicar el comprobante.
Reenvia el comprobante por WhatsApp.
Si algo falla, crea ticket y escala a agente.
Todo queda visible en panel de agente y auditado.
```

El MVP no busca cubrir todos los modulos del SaaS final. Busca validar la vertical critica completa: WhatsApp + IA + identidad + core de apuestas + comprobante + agente + ticket + auditoria.

### 2. Alcance Incluido

#### 2.1 WhatsApp

Incluye:

- Configuracion de WhatsApp Cloud API.
- Verificacion de webhook.
- Recepcion de mensajes entrantes.
- Envio de mensajes de texto.
- Envio de documentos PDF.
- Recepcion de estados basicos de entrega.
- Idempotencia de mensajes entrantes.

No incluye:

- Campanas masivas.
- Plantillas avanzadas.
- Multiples numeros por tenant.
- Omnicanalidad distinta de WhatsApp.

#### 2.2 IA Conversacional

Incluye:

- Deteccion de intencion `resend_receipt`.
- Deteccion de solicitud de asesor.
- Respuestas automaticas guiadas.
- Solicitud de datos faltantes.
- Escalamiento si no entiende.
- Guardrail basico para no revelar datos sin identidad.

No incluye:

- Constructor visual de flujos.
- RAG completo.
- Entrenamiento avanzado.
- Multiples idiomas.

#### 2.3 Identidad

Incluye:

- Validacion por telefono + documento.
- Integracion con API interna de usuario.
- Estado de cliente validado durante la conversacion.
- Bloqueo del flujo si no valida.

No incluye:

- MFA avanzado.
- Biometria.
- Validacion documental externa.

#### 2.4 Apuestas Y Comprobantes

Incluye:

- Consulta de apuestas recientes.
- Listado de maximo 5 apuestas.
- Seleccion de apuesta por numero.
- Consulta del comprobante asociado.
- Reenvio PDF por WhatsApp.

No incluye:

- Consulta historica avanzada.
- Edicion de apuestas.
- Reprocesamiento de comprobantes.
- Reenvio masivo.

#### 2.5 Tickets

Incluye:

- Crear ticket automatico si falla el flujo.
- Ver tickets en panel de agente.
- Cambiar estado basico.
- Asociar ticket a conversacion/contacto.

No incluye:

- SLA avanzado.
- Kanban completo.
- Aprobaciones.
- Flujos complejos de reclamo.

#### 2.6 Panel De Agente

Incluye:

- Login.
- Sidebar.
- Dashboard basico.
- Lista de conversaciones.
- Chat.
- Panel de informacion del cliente.
- Acciones rapidas.
- Lista de tickets.

No incluye:

- Reportes avanzados.
- Gestion de campanas.
- Base de conocimiento.
- Configuracion avanzada.

#### 2.7 Auditoria Basica

Incluye:

- Registro de mensaje recibido.
- Intencion detectada.
- Validacion de identidad.
- Consulta de apuestas.
- Consulta/reenvio de comprobante.
- Ticket creado.
- Agente responde.

No incluye:

- Exportacion avanzada.
- Retencion configurable.
- Busqueda forense avanzada.

### 3. Modulos MVP

```txt
Auth
Usuarios basicos
WhatsApp Webhook
Mensajes
Conversaciones
IA basica
Contactos
Validacion de identidad
Apuestas recientes
Comprobantes
Tickets
Panel de agente
Auditoria basica
Configuracion tecnica minima
```

### 4. Historias De Usuario

#### HU-001 Login De Agente

Como agente, quiero iniciar sesion para acceder al panel de atencion.

Criterios:

- Login con email y contrasena.
- Token JWT emitido.
- Usuario ve dashboard.

#### HU-002 Recepcion De Mensaje WhatsApp

Como cliente, quiero escribir por WhatsApp para solicitar ayuda.

Criterios:

- Webhook recibe mensaje.
- Se crea contacto si no existe.
- Se crea conversacion.
- Se guarda mensaje.

#### HU-003 Deteccion De Intencion

Como sistema, quiero detectar "no me llego el comprobante" para iniciar el flujo correcto.

Criterios:

- Mensaje se clasifica como `resend_receipt`.
- Confianza queda registrada.
- Si confianza baja, se escala.

#### HU-004 Validacion De Identidad

Como cliente, quiero validar mi identidad para recibir informacion segura.

Criterios:

- IA solicita documento.
- Sistema consulta API interna.
- Si coincide telefono/documento, continua.
- Si no coincide, bloquea y crea ticket.

#### HU-005 Consulta De Apuestas Recientes

Como cliente validado, quiero ver mis apuestas recientes para elegir la correcta.

Criterios:

- Sistema consulta maximo 5 apuestas.
- IA muestra lista numerada.
- Cliente selecciona una opcion.

#### HU-006 Reenvio De Comprobante

Como cliente, quiero recibir el comprobante por WhatsApp.

Criterios:

- Sistema obtiene comprobante de la apuesta.
- Sistema envia PDF por WhatsApp.
- Estado del mensaje se registra.
- Auditoria registra reenvio.

#### HU-007 Ticket Por Error

Como cliente, quiero que se cree un caso si el sistema no puede resolver.

Criterios:

- Si falla identidad, apuestas, comprobante o envio, se crea ticket.
- Cliente recibe numero de caso.
- Agente ve ticket.

#### HU-008 Panel De Agente

Como agente, quiero ver conversaciones, cliente y tickets para intervenir si hace falta.

Criterios:

- Lista conversaciones.
- Chat visible.
- Panel cliente visible.
- Tickets asociados visibles.
- Agente puede responder.

#### HU-009 Auditoria Basica

Como auditor, quiero ver acciones sensibles para trazabilidad.

Criterios:

- Cada evento relevante queda registrado.
- Se puede listar auditoria basica.

### 5. APIs MVP

#### Auth

```http
POST /api/v1/auth/login
GET  /api/v1/auth/me
```

#### WhatsApp

```http
GET  /api/v1/webhooks/meta/whatsapp
POST /api/v1/webhooks/meta/whatsapp
POST /api/v1/webhooks/meta/whatsapp/test
```

#### Conversaciones

```http
GET  /api/v1/conversations
GET  /api/v1/conversations/:id
POST /api/v1/conversations/:id/messages
POST /api/v1/conversations/:id/assign
POST /api/v1/conversations/:id/close
```

#### Contactos E Identidad

```http
GET  /api/v1/contacts
GET  /api/v1/contacts/:id
POST /api/v1/contacts/:id/verify-identity
```

#### IA

```http
POST /api/v1/ai/classify
POST /api/v1/ai/execute-resend-receipt-flow
```

#### Apuestas Y Comprobantes

```http
GET  /api/v1/customers/:contactId/bets?limit=5
GET  /api/v1/customers/:contactId/bets/:betId/receipt
POST /api/v1/customers/:contactId/receipts/:receiptId/resend-whatsapp
```

#### Tickets

```http
GET  /api/v1/tickets
POST /api/v1/tickets
PATCH /api/v1/tickets/:id
```

#### Auditoria

```http
GET /api/v1/audit-logs
```

### 6. Pantallas MVP

#### 6.1 Login

Componentes:

- Email.
- Contrasena.
- Boton entrar.
- Mensaje de error.

#### 6.2 Dashboard

Componentes:

- Conversaciones abiertas.
- Tickets abiertos.
- Mensajes recibidos.
- Automatizaciones exitosas.
- Errores de integracion.

#### 6.3 Conversaciones

Componentes:

- Lista de conversaciones.
- Chat.
- Estado de conversacion.
- Mensajes de cliente, IA y agente.
- Composer de agente.
- Indicador de ventana WhatsApp.

#### 6.4 Panel Cliente

Componentes:

- Nombre o telefono.
- Documento enmascarado.
- Estado de identidad.
- Apuestas recientes.
- Tickets asociados.
- Acciones rapidas.

#### 6.5 Tickets

Componentes:

- Tabla de tickets.
- Estado.
- Prioridad.
- Contacto.
- Conversacion asociada.

#### 6.6 Auditoria

Componentes:

- Tabla de eventos.
- Fecha.
- Actor.
- Accion.
- Entidad.
- Resultado.

### 7. Modelo De Datos MVP

Tablas minimas:

```txt
tenants
users
roles
permissions
user_roles
role_permissions
contacts
conversations
messages
tickets
bets
receipts
audit_logs
whatsapp_webhook_events
integration_events
```

Campos clave:

```txt
contacts:
  id, tenant_id, primary_phone, document_hash, document_masked, verified

conversations:
  id, tenant_id, contact_id, status, assigned_user_id, last_message_at

messages:
  id, tenant_id, conversation_id, direction, sender_type, type, body, provider_message_id, status

tickets:
  id, tenant_id, contact_id, conversation_id, title, intent, priority, status

bets:
  id, tenant_id, contact_id, external_id, game_name, amount, status, placed_at

receipts:
  id, tenant_id, contact_id, external_id, amount, status, file_name, storage_key

audit_logs:
  id, tenant_id, actor_type, actor_user_id, action, entity_type, entity_id, metadata, created_at
```

### 8. Equipo MVP

Equipo minimo:

```txt
1 Product Owner parcial
1 Tech Lead / Arquitecto
1 Backend Developer
1 Frontend Developer
1 AI Engineer parcial
1 QA Engineer parcial
1 DevOps parcial
1 Especialista integraciones parcial
```

Equipo recomendado:

```txt
1 Product Owner
1 Tech Lead
2 Backend Developers
1 Frontend Developer
1 AI Engineer
1 QA Engineer
1 DevOps parcial
```

### 9. Tiempo Estimado

MVP realista:

```txt
8 a 12 semanas
```

Distribucion:

```txt
Semana 1-2: base tecnica, auth, DB, layout
Semana 3-4: WhatsApp webhook, mensajes, conversaciones
Semana 5-6: IA intencion, identidad, apuestas
Semana 7-8: comprobantes, reenvio WhatsApp, tickets
Semana 9-10: panel agente, auditoria, QA
Semana 11-12: hardening, staging, piloto
```

Dependencias que pueden aumentar tiempo:

- APIs internas no listas.
- Meta Business no configurado.
- Validacion de identidad compleja.
- Reglas regulatorias adicionales.
- Ambientes sandbox inestables.

### 10. Criterios De Exito

#### Producto

- Cliente recibe comprobante por WhatsApp sin agente en al menos el flujo feliz.
- Cliente recibe ticket si el flujo falla.
- Agente puede ver e intervenir la conversacion.
- Auditoria permite reconstruir el caso.

#### Tecnicos

- Webhook WhatsApp responde en menos de 2 segundos.
- No se duplican mensajes por reintentos de Meta.
- API aplica tenant isolation.
- JWT protege endpoints internos.
- PostgreSQL persiste datos principales.
- Reenvio PDF queda registrado.

#### Negocio

- Al menos 50% de solicitudes de comprobante se resuelven automaticamente en piloto.
- Tiempo de primera respuesta menor a 10 segundos para respuesta IA.
- Agentes reducen consultas manuales para comprobantes.
- No hay incidentes de datos sensibles durante piloto.

#### QA

- E2E "No me llego el comprobante" pasa completo.
- Casos de error crean ticket.
- Identidad invalida bloquea datos.
- Auditoria registra eventos criticos.
- Pruebas de permisos pasan.

### 11. Fuera De Alcance MVP

```txt
Campanas masivas.
Plantillas complejas.
Facturacion completa.
Pagos y premios completos.
RAG avanzado.
Constructor visual de flujos.
Reportes avanzados.
Multi-WABA.
Omnicanalidad adicional.
Facturacion SaaS.
Alta disponibilidad multi-region.
```

### 12. Decision CTO

El MVP debe ser una vertical delgada pero completa. No se debe construir primero todo el backoffice. La prioridad es validar que la plataforma puede resolver automaticamente un caso real de alto volumen y valor operativo: reenvio de comprobante por WhatsApp con IA, identidad, APIs internas, agente y auditoria.
