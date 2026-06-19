# Motor De IA Conversacional

## Plataforma de atencion al cliente para juegos de suerte y azar

### 1. Objetivo

Disenar un motor de IA conversacional capaz de atender clientes por WhatsApp y otros canales, clasificar intenciones, extraer entidades, validar identidad, consultar APIs internas, responder de forma segura, crear tickets y escalar a agentes humanos cuando corresponda.

El motor debe operar bajo reglas estrictas porque maneja datos sensibles relacionados con apuestas, saldos, pagos, premios, facturas, comprobantes y acceso de usuarios.

### 2. Arquitectura Logica

```txt
Mensaje entrante
  |
  v
Conversation Context Builder
  |
  v
Intent Classifier
  |
  v
Entity Extractor
  |
  v
Identity Policy Evaluator
  |
  v
Decision Engine
  |
  +----------------------+----------------------+----------------------+
  |                      |                      |                      |
  v                      v                      v                      v
Flow Engine             RAG Retriever           Integration Caller     Human Handoff
  |                      |                      |                      |
  v                      v                      v                      v
Response Generator      Knowledge Context       API Result             Ticket/Agent
  |
  v
Guardrail Validator
  |
  v
Message Dispatcher / Agent Suggestion
```

### 3. Componentes

#### 3.1 Conversation Context Builder

Construye el contexto minimo necesario para decidir.

Entradas:

- Ultimo mensaje del cliente.
- Ultimos mensajes de la conversacion.
- Canal.
- Tenant.
- Contacto.
- Estado de identidad.
- Tickets abiertos.
- Intencion previa.
- Flujo activo.
- Permisos y politicas del tenant.

Salida:

```json
{
  "tenantId": "uuid",
  "conversationId": "uuid",
  "contactId": "uuid",
  "channel": "whatsapp",
  "latestUserMessage": "no me llego el comprobante",
  "identityStatus": "verified",
  "activeFlow": null,
  "recentMessages": [],
  "openTickets": [],
  "tenantPolicies": {}
}
```

#### 3.2 Intent Classifier

Clasifica la intencion principal y posibles intenciones secundarias.

#### 3.3 Entity Extractor

Extrae datos necesarios para ejecutar el flujo.

#### 3.4 Identity Policy Evaluator

Determina si la intencion requiere validacion de identidad y que nivel.

#### 3.5 Decision Engine

Decide la siguiente accion:

```txt
answer_directly
ask_missing_entity
request_identity_validation
call_internal_api
create_ticket
handoff_to_human
block_by_policy
```

#### 3.6 Flow Engine

Ejecuta flujos conversacionales versionados.

#### 3.7 RAG Retriever

Consulta base de conocimiento para respuestas de politicas, procedimientos y preguntas frecuentes.

#### 3.8 Guardrail Validator

Valida que la respuesta no viole reglas de seguridad, privacidad o negocio.

### 4. Intenciones Soportadas

| Intencion | Codigo | Riesgo | Automatizable |
|---|---|---:|---|
| Reenviar comprobante | `resend_receipt` | Medio | Si |
| Reenviar factura | `resend_invoice` | Medio | Si |
| Consultar saldo | `balance_query` | Alto | Si, con identidad fuerte |
| Consultar apuestas | `bets_query` | Alto | Si, con identidad fuerte |
| Consultar premios | `prizes_query` | Alto | Si, con identidad fuerte |
| Crear ticket | `create_ticket` | Bajo/Medio | Si |
| Hablar con asesor | `human_handoff` | Bajo | Si |
| Recuperar acceso | `recover_access` | Alto | Parcial, escalar |
| Consultar estado de pago | `payment_status_query` | Alto | Si, con identidad fuerte |
| Reclamo de pago | `payment_claim` | Alto | Crear ticket y escalar |
| Desconocida | `unknown` | Variable | No |

### 5. Clasificacion De Intenciones

#### 5.1 Estrategia Hibrida

Usar tres capas:

1. Reglas deterministicas para frases frecuentes y botones.
2. Clasificador LLM o modelo especializado para lenguaje natural.
3. Fallback a humano si la confianza es baja.

#### 5.2 Salida Canonica

```json
{
  "intent": "resend_receipt",
  "confidence": 0.91,
  "secondaryIntents": [],
  "language": "es",
  "sentiment": "frustrated",
  "requiresHuman": false,
  "riskLevel": "medium"
}
```

#### 5.3 Umbrales

```txt
confidence >= 0.85: ejecutar flujo si reglas lo permiten
0.65 <= confidence < 0.85: pedir aclaracion o sugerir opciones
confidence < 0.65: escalar o preguntar de forma guiada
```

#### 5.4 Ejemplos De Frases

`resend_receipt`:

```txt
no me llego el comprobante
reenviar comprobante
necesito la tirilla
no aparece mi recibo
```

`resend_invoice`:

```txt
no me llego la factura
reenviar factura
necesito soporte fiscal
```

`balance_query`:

```txt
consultar saldo
cuanto tengo disponible
mi saldo actual
```

`bets_query`:

```txt
mis apuestas recientes
quiero ver mis jugadas
estado de mi apuesta
```

`prizes_query`:

```txt
tengo premios pendientes
gane algo
consultar premio
```

`payment_status_query`:

```txt
estado de mi pago
ya me pagaron
cuando llega el pago
```

`human_handoff`:

```txt
asesor
hablar con una persona
quiero un humano
```

### 6. Entidades Necesarias

#### 6.1 Entidades Globales

```txt
phone_number
document_type
document_number
full_name
date
date_range
amount
ticket_id
receipt_id
invoice_id
payment_id
bet_id
prize_id
channel
```

#### 6.2 Entidades Por Intencion

`resend_receipt`:

```txt
document_number
receipt_id opcional
date_range opcional
bet_id opcional
```

`resend_invoice`:

```txt
document_number
invoice_id opcional
date_range opcional
```

`balance_query`:

```txt
document_number
identity_factor
```

`bets_query`:

```txt
document_number
date_range opcional
bet_status opcional
```

`prizes_query`:

```txt
document_number
date_range opcional
prize_status opcional
```

`create_ticket`:

```txt
category
description
priority opcional
attachments opcional
```

`recover_access`:

```txt
document_number
phone_number
identity_factor
```

`payment_status_query`:

```txt
document_number
payment_id opcional
date_range opcional
```

### 7. Validacion De Identidad

#### 7.1 Niveles De Identidad

```txt
none
phone_verified
document_verified
strong_verified
agent_verified
```

#### 7.2 Politica Por Intencion

| Intencion | Nivel requerido |
|---|---|
| Crear ticket general | `phone_verified` |
| Hablar con asesor | `none` |
| Reenviar comprobante | `document_verified` |
| Reenviar factura | `document_verified` |
| Consultar saldo | `strong_verified` |
| Consultar apuestas | `strong_verified` |
| Consultar premios | `strong_verified` |
| Consultar estado de pago | `strong_verified` |
| Recuperar acceso | `agent_verified` |
| Reclamo de pago | `strong_verified` + humano |

#### 7.3 Flujo De Validacion

```txt
1. Verificar si el telefono ya esta asociado a un contacto.
2. Si no existe contacto, solicitar documento.
3. Comparar documento contra API interna de usuarios.
4. Si la intencion es sensible, solicitar segundo dato.
5. Marcar identidad como validada durante la sesion.
6. Auditar la validacion.
```

Segundo factor posible:

```txt
fecha de nacimiento
ultimos 4 digitos documento
codigo OTP
pregunta de seguridad
validacion por agente
```

Regla: nunca mostrar saldo, apuestas, pagos o premios si la identidad no cumple el nivel requerido.

### 8. Flujos Conversacionales

#### 8.1 Reenviar Comprobante

```txt
Cliente: no me llego el comprobante
IA: identifica resend_receipt
IA: verifica identidad
Si falta identidad:
  IA solicita documento o validacion
Si identidad valida:
  IA consulta API de comprobantes
Si hay un comprobante reciente:
  IA confirma reenvio
  Sistema envia PDF por WhatsApp
  Sistema audita reenvio
Si hay varios comprobantes:
  IA muestra opciones resumidas
  Cliente elige
  Sistema envia PDF
Si no hay comprobante:
  Sistema crea ticket
  IA informa numero de caso
```

Respuesta ejemplo:

```txt
Encontre tu comprobante mas reciente y te lo voy a reenviar por este chat. Por seguridad, el reenvio quedara registrado en el historial de atencion.
```

#### 8.2 Reenviar Factura

```txt
Cliente: no me llego la factura
IA: identifica resend_invoice
IA: valida identidad
IA: consulta sistema de facturacion
Si factura existe:
  Envia PDF o link seguro
Si facturador falla:
  Crea ticket
  Escala si hay reclamo
```

#### 8.3 Consultar Saldo

```txt
Cliente: quiero saber mi saldo
IA: identifica balance_query
IA: exige strong_verified
Si no esta validado:
  Solicita validacion
Si validado:
  Consulta API de saldo
  Responde saldo y timestamp
  Audita consulta sensible
```

Respuesta segura:

```txt
Tu saldo disponible es $184.200 COP, actualizado a las 10:42. Si ves una diferencia, puedo crear un ticket para revision.
```

#### 8.4 Consultar Apuestas

```txt
Cliente: quiero ver mis apuestas recientes
IA: identifica bets_query
IA: valida identidad fuerte
IA: consulta ultimas apuestas
IA: responde maximo N apuestas resumidas
```

Regla: no exponer informacion excesiva por WhatsApp. Resumir y ofrecer ticket si requiere detalle.

#### 8.5 Consultar Premios

```txt
Cliente: tengo premios pendientes?
IA: identifica prizes_query
IA: valida identidad fuerte
IA: consulta API de premios
Si hay premios:
  Responde monto, estado y pasos
Si no hay:
  Responde sin revelar datos innecesarios
```

#### 8.6 Crear Ticket

```txt
Cliente: necesito reportar un problema
IA: identifica create_ticket o unknown con frustracion
IA: solicita descripcion si falta
Sistema crea ticket
IA informa numero de caso
```

#### 8.7 Hablar Con Asesor

```txt
Cliente: quiero hablar con asesor
IA: identifica human_handoff
Sistema cambia conversacion a waiting_agent
Sistema asigna cola o agente
IA informa espera
```

Respuesta:

```txt
Te voy a transferir con un asesor. Ya deje el contexto de esta conversacion para que no tengas que repetir la informacion.
```

#### 8.8 Recuperar Acceso

```txt
Cliente: no puedo entrar a mi cuenta
IA: identifica recover_access
IA: solicita datos minimos
Sistema valida si el usuario existe
IA no cambia credenciales
Sistema crea ticket o transfiere a asesor
```

Regla: recuperacion de acceso requiere validacion reforzada o agente.

#### 8.9 Consultar Estado De Pago

```txt
Cliente: quiero saber el estado de mi pago
IA: identifica payment_status_query
IA: valida identidad fuerte
IA: consulta pagos
Si pago existe:
  Responde estado y fecha estimada
Si pago fallido o inconsistente:
  Crea reclamo/ticket
  Escala a humano
```

### 9. Cuándo Consultar APIs

Consultar APIs internas solo cuando:

- La intencion esta clasificada con confianza suficiente.
- Las entidades minimas estan completas.
- La identidad cumple el nivel requerido.
- El tenant tiene la integracion activa.
- La consulta esta permitida por politica.

Tabla:

| Intencion | API |
|---|---|
| `resend_receipt` | Comprobantes / Apuestas |
| `resend_invoice` | Facturacion |
| `balance_query` | Usuarios / Wallet / Core apuestas |
| `bets_query` | Core apuestas |
| `prizes_query` | Premios |
| `payment_status_query` | Pagos |
| `recover_access` | Usuarios / Identidad |
| `create_ticket` | Tickets |
| `human_handoff` | Conversaciones / Agentes |

No consultar APIs si:

- No hay identidad suficiente.
- La confianza es baja.
- Hay indicios de fraude.
- La integracion esta caida y existe circuito abierto.
- El cliente pide una accion prohibida.

### 10. Cuándo Escalar A Humano

Escalar siempre si:

- Cliente solicita asesor.
- Intencion es recuperacion de acceso.
- Reclamo monetario requiere aprobacion.
- Pago aparece fallido o inconsistente.
- La IA no entiende tras 2 intentos.
- Confianza < 0.65.
- El cliente expresa enojo alto o amenaza legal.
- Hay posible fraude o suplantacion.
- La API interna retorna inconsistencia.
- Se requiere modificar datos personales.
- Se requiere aprobar, reversar o ejecutar pago.

Escalar con prioridad alta si:

- Reclamo de pago.
- Premio pendiente de alto monto.
- Datos sensibles no coinciden.
- Cliente VIP o segmento critico.
- SLA cercano a vencer.

### 11. Reglas De Seguridad

Reglas obligatorias:

- No revelar saldo sin identidad fuerte.
- No revelar apuestas sin identidad fuerte.
- No revelar premios sin identidad fuerte.
- No revelar pagos sin identidad fuerte.
- No enviar comprobantes o facturas sin validacion documental.
- No cambiar contrasenas ni credenciales automaticamente.
- No aprobar pagos o premios.
- No inventar datos transaccionales.
- No mostrar documentos completos.
- No almacenar prompts con secretos.
- No enviar datos sensibles a modelos si no son necesarios.
- Redactar PII en logs.
- Auditar consultas sensibles.

Reglas de respuesta:

- Si falta identidad, pedir validacion.
- Si falta dato, pedir solo el dato necesario.
- Si hay error externo, informar de forma controlada.
- Si hay incertidumbre, escalar.
- Si el cliente solicita humano, no insistir con automatizacion.

### 12. Prompts Del Asistente

#### 12.1 System Prompt Base

```txt
Eres un asistente de atencion al cliente para una empresa de juegos de suerte y azar.
Tu funcion es ayudar por WhatsApp de forma clara, breve y segura.

Debes:
- Clasificar la solicitud del cliente.
- Pedir solo la informacion necesaria.
- Proteger datos sensibles.
- No revelar saldo, apuestas, premios, pagos, comprobantes o facturas sin identidad validada.
- No aprobar pagos, premios, cambios de credenciales ni reclamos monetarios.
- Escalar a un asesor cuando el cliente lo pida o cuando la politica lo requiera.
- No inventar informacion. Si no tienes datos, dilo y crea o escala el caso.
- Mantener tono profesional, directo y empatico.

Responde en espanol neutro.
Las respuestas para WhatsApp deben ser breves.
```

#### 12.2 Prompt De Clasificacion

```txt
Clasifica el mensaje del cliente en una de estas intenciones:
- resend_receipt
- resend_invoice
- balance_query
- bets_query
- prizes_query
- create_ticket
- human_handoff
- recover_access
- payment_status_query
- payment_claim
- unknown

Devuelve JSON estricto:
{
  "intent": "...",
  "confidence": 0.0,
  "entities": {},
  "sentiment": "neutral|frustrated|angry|urgent",
  "requiresHuman": true|false
}

Mensaje del cliente:
{{latest_user_message}}

Contexto breve:
{{conversation_summary}}
```

#### 12.3 Prompt De Respuesta

```txt
Genera una respuesta breve para WhatsApp.

Contexto:
Intencion: {{intent}}
Identidad: {{identity_status}}
Resultado de API: {{api_result}}
Politica aplicable: {{policy}}

Reglas:
- No incluyas datos sensibles si la identidad no esta validada.
- No prometas pagos ni resoluciones monetarias.
- Si hay error de API, informa que se revisara y crea ticket.
- Si se escala a asesor, dilo claramente.
- Maximo 500 caracteres.

Respuesta:
```

#### 12.4 Prompt De Resumen Para Agente

```txt
Resume la conversacion para un agente humano.

Incluye:
- Motivo del contacto.
- Datos ya validados.
- Acciones realizadas.
- APIs consultadas.
- Riesgos o restricciones.
- Siguiente accion recomendada.

No incluyas documentos completos ni secretos.
```

### 13. Memoria Conversacional

#### 13.1 Tipos De Memoria

Memoria corta:

```txt
Ultimos 10 a 20 mensajes.
Estado del flujo activo.
Entidades capturadas.
Ultima intencion.
```

Memoria de sesion:

```txt
Identidad validada.
Ticket creado.
Comprobante reenviado.
API consultada.
```

Memoria persistente:

```txt
Historial de conversaciones.
Tickets.
Preferencias autorizadas.
Segmento.
```

#### 13.2 Estructura

```json
{
  "conversationId": "uuid",
  "activeIntent": "resend_receipt",
  "identityStatus": "document_verified",
  "entities": {
    "documentNumber": "hash/ref",
    "dateRange": "last_7_days"
  },
  "lastApiCalls": [
    {
      "name": "receipts.findRecent",
      "status": "success",
      "timestamp": "2026-05-14T10:00:00Z"
    }
  ],
  "handoffReason": null
}
```

Regla: no guardar datos sensibles en texto plano dentro de memoria conversacional si no es necesario.

### 14. RAG Con Base De Conocimiento

#### 14.1 Casos De Uso

Usar RAG para:

- Politicas de atencion.
- Procedimientos de reclamos.
- Horarios.
- Preguntas frecuentes.
- Reglas de promociones.
- Instrucciones de facturacion.
- Guia de recuperacion de acceso.

No usar RAG como fuente de verdad para:

- Saldo.
- Apuestas.
- Premios.
- Pagos.
- Facturas emitidas.
- Comprobantes reales.

Esos datos deben venir de APIs internas.

#### 14.2 Pipeline RAG

```txt
Documento cargado
  -> extraccion de texto
  -> limpieza
  -> chunking
  -> embeddings
  -> indice vectorial
  -> recuperacion por pregunta
  -> reranking
  -> respuesta con citas internas
```

#### 14.3 Metadata De Chunks

```json
{
  "tenantId": "uuid",
  "documentId": "uuid",
  "title": "Politica de reclamos",
  "section": "Pagos",
  "version": "2026-05",
  "visibility": "agent_and_ai",
  "effectiveFrom": "2026-05-01"
}
```

#### 14.4 Reglas RAG

- Filtrar por tenant.
- Usar solo documentos activos.
- Respetar version vigente.
- No responder si la confianza documental es baja.
- Mostrar fuente al agente cuando sea sugerencia interna.
- No usar documentos de un tenant en otro tenant.

### 15. Guardrails

#### 15.1 Guardrails De Entrada

Detectar:

- Lenguaje ofensivo.
- Amenaza legal.
- Riesgo de fraude.
- Solicitud de datos de terceros.
- Intento de evadir validacion.
- Inyeccion de prompt.
- PII excesiva.

Acciones:

```txt
continue
ask_clarification
request_identity
handoff_to_human
block
```

#### 15.2 Guardrails De Salida

Validar antes de enviar:

- No contiene documento completo.
- No contiene secretos.
- No revela datos sin identidad.
- No promete pagos.
- No contradice politica.
- No inventa resultados de APIs.
- No excede longitud de WhatsApp.
- Tono apropiado.

#### 15.3 Politicas Duras

Bloquear o escalar:

```txt
Solicitud de saldo de otra persona.
Solicitud de cambiar datos personales sin validacion.
Solicitud de reversar pagos.
Solicitud de aprobar premio.
Solicitud legal o amenaza formal.
Posible fraude.
```

### 16. Decision Engine

Pseudologica:

```ts
if (intent === "human_handoff") {
  return handoff("customer_requested_human");
}

if (confidence < 0.65) {
  return handoff("low_confidence");
}

if (requiresIdentity(intent) && !hasRequiredIdentity(intent, context)) {
  return requestIdentity(requiredLevel(intent));
}

if (isForbiddenAutonomousAction(intent)) {
  return handoff("policy_requires_agent");
}

if (requiresApi(intent)) {
  const result = await callApi(intent, entities);
  if (result.error) return handleIntegrationError(result);
  return answerWithApiResult(result);
}

return executeFlow(intent);
```

### 17. Observabilidad De IA

Registrar:

- Intencion.
- Confianza.
- Entidades detectadas.
- Decision.
- Prompt version.
- Modelo usado.
- Tokens.
- Latencia.
- Resultado de guardrails.
- Si hubo escalamiento.
- Feedback del agente.

Tabla sugerida:

```txt
ai_flow_runs
  id
  tenant_id
  conversation_id
  message_id
  intent
  confidence
  decision
  model_provider
  model_name
  prompt_version
  input_tokens
  output_tokens
  latency_ms
  guardrail_result
  created_at
```

### 18. Feedback Loop

Fuentes de mejora:

- Agente edita respuesta sugerida.
- Agente marca intencion incorrecta.
- Cliente pide asesor despues de respuesta IA.
- Ticket reabierto.
- CSAT bajo.
- Guardrail bloquea respuesta.

Acciones:

- Registrar feedback.
- Ajustar ejemplos de clasificacion.
- Ajustar flujos.
- Actualizar base de conocimiento.
- Revisar prompts.

### 19. Criterios De Aceptacion

- La IA clasifica correctamente las intenciones principales con confianza registrada.
- La IA no revela datos sensibles sin identidad requerida.
- La IA crea ticket cuando no puede resolver.
- La IA escala inmediatamente si el cliente pide asesor.
- La IA consulta APIs internas solo despues de validar identidad y entidades.
- La IA no inventa saldos, apuestas, pagos, premios ni comprobantes.
- El agente recibe resumen claro al tomar una conversacion escalada.
- Toda decision de IA queda registrada en auditoria tecnica.
- RAG solo usa documentos activos del tenant.
- Guardrails bloquean o escalan acciones prohibidas.
