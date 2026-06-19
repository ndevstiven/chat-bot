# Integracion Meta WhatsApp Business Cloud API

## Plataforma SaaS de atencion al cliente con IA

### 1. Objetivo

Integrar la plataforma SaaS con Meta WhatsApp Business Cloud API para recibir mensajes de clientes, responder desde IA o agentes humanos, enviar documentos, imagenes, botones interactivos, plantillas aprobadas, recibir estados de entrega y mantener trazabilidad completa de cada conversacion.

La integracion debe ser multi-tenant, segura, idempotente, auditable y tolerante a fallos.

### 2. Componentes De La Integracion

```txt
Cliente WhatsApp
  |
  v
Meta WhatsApp Business Cloud API
  |
  | Webhooks: mensajes, estados, errores
  v
SaaS Webhook Endpoint
  |
  | validacion de firma, idempotencia, normalizacion
  v
Cola whatsapp.inbound
  |
  v
Procesador de mensajes entrantes
  |
  +-- Contactos
  +-- Conversaciones
  +-- Mensajes
  +-- IA
  +-- Tickets
  +-- Auditoria
  |
  v
Cola whatsapp.outbound
  |
  v
WhatsApp Send Worker
  |
  v
Graph API /{phone_number_id}/messages
```

### 3. Configuracion De App En Meta

#### 3.1 Requisitos Previos

- Cuenta Meta for Developers.
- Business Manager verificado o en proceso segun el alcance.
- WhatsApp Business Account, WABA.
- Numero telefonico agregado y registrado para Cloud API.
- App de Meta con producto WhatsApp habilitado.
- Permisos:
  - `whatsapp_business_messaging`.
  - `whatsapp_business_management`.
- Access token de System User para produccion.
- URL publica HTTPS para webhook.
- Verify token definido por la aplicacion.
- App Secret para validar firmas.

#### 3.2 Pasos De Configuracion

1. Crear app en Meta Developers.
2. Agregar producto `WhatsApp`.
3. Crear o vincular WABA.
4. Agregar numero de telefono.
5. Registrar numero para Cloud API si aplica.
6. Generar token de System User con permisos requeridos.
7. Configurar webhook callback URL:

```txt
https://api.tu-saas.com/api/v1/webhooks/meta/whatsapp
```

8. Configurar `verify_token`.
9. Suscribir la app al objeto/campo de WhatsApp Business Account correspondiente, especialmente eventos de mensajes.
10. Probar envio desde el panel de Meta.
11. Pasar la app a modo Live para produccion.

#### 3.3 Variables Por Tenant

```txt
tenant_id
waba_id
phone_number_id
display_phone_number
business_account_id
access_token_secret_ref
app_secret_secret_ref
verify_token_hash
graph_api_version
webhook_status
quality_rating
messaging_limit_tier
```

Regla: nunca guardar access tokens o app secrets en texto plano. Usar Secret Manager o cifrado fuerte.

### 4. Endpoints De Meta Usados

Base:

```txt
https://graph.facebook.com/v{GRAPH_VERSION}
```

Enviar mensajes:

```txt
POST /{phone_number_id}/messages
```

Subir media:

```txt
POST /{phone_number_id}/media
```

Consultar media:

```txt
GET /{media_id}
```

Descargar media:

```txt
GET {media_url}
```

Gestionar plantillas, por Business Management API:

```txt
GET  /{waba_id}/message_templates
POST /{waba_id}/message_templates
```

Nota: fijar explicitamente la version de Graph API por tenant o por despliegue para evitar cambios no controlados.

### 5. Webhook De Recepcion

#### 5.1 Verificacion Del Webhook

Meta ejecuta una solicitud GET para validar el endpoint.

Endpoint SaaS:

```txt
GET /api/v1/webhooks/meta/whatsapp
```

Query params:

```txt
hub.mode
hub.verify_token
hub.challenge
```

Logica:

```ts
if (mode === "subscribe" && verifyTokenIsValid(token)) {
  return response.status(200).send(challenge);
}

return response.sendStatus(403);
```

Respuesta exitosa:

```txt
hub.challenge
```

#### 5.2 Recepcion De Eventos

Endpoint:

```txt
POST /api/v1/webhooks/meta/whatsapp
```

Headers relevantes:

```txt
Content-Type: application/json
X-Hub-Signature-256: sha256=<signature>
```

Flujo recomendado:

1. Leer body crudo.
2. Validar firma HMAC SHA-256.
3. Parsear JSON.
4. Resolver tenant por `metadata.phone_number_id`.
5. Guardar payload crudo.
6. Aplicar idempotencia.
7. Responder `200 OK` rapidamente.
8. Encolar procesamiento en `whatsapp.inbound`.

### 6. Validacion De Firma

Meta envia `X-Hub-Signature-256`. La aplicacion debe calcular HMAC SHA-256 del body crudo usando el App Secret.

Pseudocodigo:

```ts
import crypto from "node:crypto";

function isValidMetaSignature(rawBody: Buffer, header: string, appSecret: string): boolean {
  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const received = header.replace("sha256=", "");

  return crypto.timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(received, "hex")
  );
}
```

Reglas:

- Usar body crudo, no el objeto JSON reserializado.
- Comparar con `timingSafeEqual`.
- Rechazar payloads sin firma en produccion.
- No confundir `verify_token` con `app_secret`.

### 7. Estructura General De Webhook

Payload simplificado:

```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "WABA_ID",
      "changes": [
        {
          "field": "messages",
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "573001112233",
              "phone_number_id": "PHONE_NUMBER_ID"
            },
            "contacts": [
              {
                "profile": {
                  "name": "Cliente Demo"
                },
                "wa_id": "573001234567"
              }
            ],
            "messages": [
              {
                "from": "573001234567",
                "id": "wamid.ID",
                "timestamp": "1715700000",
                "type": "text",
                "text": {
                  "body": "no me llego el comprobante"
                }
              }
            ]
          }
        }
      ]
    }
  ]
}
```

### 8. Normalizacion Interna De Mensajes

Convertir payload Meta a evento canonico:

```json
{
  "tenantId": "uuid",
  "channel": "whatsapp",
  "provider": "meta",
  "phoneNumberId": "PHONE_NUMBER_ID",
  "from": "573001234567",
  "providerMessageId": "wamid.ID",
  "timestamp": "2026-05-14T10:00:00Z",
  "type": "text",
  "text": "no me llego el comprobante",
  "rawPayloadId": "uuid"
}
```

### 9. Envio De Mensajes De Texto

Endpoint Meta:

```txt
POST https://graph.facebook.com/v{VERSION}/{phone_number_id}/messages
Authorization: Bearer <ACCESS_TOKEN>
Content-Type: application/json
```

Payload:

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "text",
  "text": {
    "preview_url": false,
    "body": "Hola, estoy revisando tu caso."
  }
}
```

Respuesta esperada:

```json
{
  "messaging_product": "whatsapp",
  "contacts": [
    {
      "input": "573001234567",
      "wa_id": "573001234567"
    }
  ],
  "messages": [
    {
      "id": "wamid.OUTBOUND_ID"
    }
  ]
}
```

Persistencia interna:

```txt
messages.status = queued antes del envio
messages.provider_message_id = wamid.OUTBOUND_ID si Meta acepta
messages.status = sent o accepted segun normalizacion interna
```

### 10. Envio De Documentos PDF

Hay dos estrategias:

1. Enviar documento por URL publica o URL firmada accesible por Meta.
2. Subir media a Meta y enviar por `media_id`.

#### 10.1 Envio De PDF Por Link

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "document",
  "document": {
    "link": "https://storage.example.com/signed/comprobante.pdf",
    "caption": "Comprobante de tu apuesta",
    "filename": "comprobante-12345.pdf"
  }
}
```

Consideraciones:

- La URL debe ser accesible publicamente por Meta durante el envio.
- Usar URL firmada con expiracion suficiente.
- Definir `filename`.
- Validar tamano y MIME type.

#### 10.2 Envio De PDF Por Media ID

Primero subir media:

```txt
POST /{phone_number_id}/media
Content-Type: multipart/form-data
Authorization: Bearer <ACCESS_TOKEN>
```

Campos:

```txt
messaging_product=whatsapp
file=@comprobante.pdf
type=application/pdf
```

Luego enviar:

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "document",
  "document": {
    "id": "MEDIA_ID",
    "caption": "Comprobante de tu apuesta",
    "filename": "comprobante-12345.pdf"
  }
}
```

Recomendacion: para comprobantes/facturas sensibles, preferir media subida a Meta o URL firmada de corta vida con auditoria.

### 11. Envio De Imagenes

#### 11.1 Imagen Por Link

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "image",
  "image": {
    "link": "https://storage.example.com/signed/evidencia.jpg",
    "caption": "Imagen solicitada"
  }
}
```

#### 11.2 Imagen Por Media ID

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "image",
  "image": {
    "id": "MEDIA_ID",
    "caption": "Imagen solicitada"
  }
}
```

### 12. Botones Interactivos

Usar mensajes interactivos para opciones de baja friccion, como confirmar identidad, elegir tipo de consulta o solicitar asesor.

#### 12.1 Botones De Respuesta

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "interactive",
  "interactive": {
    "type": "button",
    "body": {
      "text": "¿Que deseas hacer?"
    },
    "action": {
      "buttons": [
        {
          "type": "reply",
          "reply": {
            "id": "consultar_saldo",
            "title": "Consultar saldo"
          }
        },
        {
          "type": "reply",
          "reply": {
            "id": "reenviar_comprobante",
            "title": "Comprobante"
          }
        },
        {
          "type": "reply",
          "reply": {
            "id": "hablar_asesor",
            "title": "Asesor"
          }
        }
      ]
    }
  }
}
```

Webhook recibido al pulsar boton:

```json
{
  "type": "interactive",
  "interactive": {
    "type": "button_reply",
    "button_reply": {
      "id": "reenviar_comprobante",
      "title": "Comprobante"
    }
  }
}
```

Regla: mapear `button_reply.id` a una intencion interna, no al texto visible.

### 13. Plantillas

Las plantillas son obligatorias para iniciar conversaciones desde la empresa fuera de la ventana permitida por WhatsApp o para casos definidos por Meta.

#### 13.1 Envio De Plantilla

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "template",
  "template": {
    "name": "reclamo_recibido",
    "language": {
      "code": "es"
    },
    "components": [
      {
        "type": "body",
        "parameters": [
          {
            "type": "text",
            "text": "Mariana"
          },
          {
            "type": "text",
            "text": "TCK-901"
          }
        ]
      }
    ]
  }
}
```

#### 13.2 Plantilla Con Documento En Header

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "template",
  "template": {
    "name": "factura_disponible",
    "language": {
      "code": "es"
    },
    "components": [
      {
        "type": "header",
        "parameters": [
          {
            "type": "document",
            "document": {
              "link": "https://storage.example.com/signed/factura.pdf",
              "filename": "factura-FV123.pdf"
            }
          }
        ]
      },
      {
        "type": "body",
        "parameters": [
          {
            "type": "text",
            "text": "Mariana"
          }
        ]
      }
    ]
  }
}
```

#### 13.3 Modelo Interno De Plantilla

```json
{
  "id": "uuid",
  "tenantId": "uuid",
  "name": "reclamo_recibido",
  "language": "es",
  "category": "UTILITY",
  "status": "approved",
  "components": [],
  "variables": ["customer_name", "ticket_id"],
  "metaTemplateId": "123456"
}
```

Reglas:

- No enviar plantillas en estado `draft`, `rejected`, `paused` o `disabled`.
- Validar todas las variables antes del envio.
- Sincronizar estados desde Meta periodicamente o por webhook si esta disponible.
- Auditar envios de plantillas relacionadas con datos sensibles.

### 14. Estados De Entrega

Meta envia estados por webhook.

Payload simplificado:

```json
{
  "statuses": [
    {
      "id": "wamid.OUTBOUND_ID",
      "status": "delivered",
      "timestamp": "1715700001",
      "recipient_id": "573001234567",
      "conversation": {
        "id": "CONVERSATION_ID",
        "origin": {
          "type": "service"
        }
      },
      "pricing": {
        "billable": true,
        "pricing_model": "CBP",
        "category": "service"
      }
    }
  ]
}
```

Estados comunes:

```txt
sent
delivered
read
failed
```

Mapeo interno:

```txt
sent -> message.status = sent
delivered -> message.status = delivered
read -> message.status = read
failed -> message.status = failed
```

Reglas:

- Los estados pueden llegar fuera de orden.
- Usar timestamp del evento.
- No degradar estado si llega un evento anterior.
- Guardar error de `failed`.

### 15. Errores Comunes

#### 15.1 Token Invalido O Sin Permisos

Sintomas:

```txt
401 / 403
OAuthException
Unsupported post request
Object does not exist or missing permissions
```

Causas:

- Token vencido.
- Token de usuario personal en vez de System User.
- Falta `whatsapp_business_messaging`.
- Falta acceso al WABA o phone number.

Accion:

- Rotar token.
- Validar permisos.
- Validar Business Manager y ownership del numero.

#### 15.2 Phone Number ID Incorrecto

Sintomas:

```txt
200 en otro entorno pero no entrega
Unsupported post request
Object not found
```

Accion:

- Validar `phone_number_id`.
- Validar que pertenece al WABA del tenant.

#### 15.3 Webhook Verificado Pero No Recibe Mensajes

Causas:

- App en modo Dev.
- No suscrito al campo correcto.
- Numero no registrado o no asociado a Cloud API.
- URL no publica o TLS invalido.
- Eventos enviados a otra app.

Accion:

- Verificar suscripcion.
- Pasar app a Live.
- Probar desde panel Meta.
- Revisar WABA y numero.

#### 15.4 Firma Invalida

Causas:

- Se usa JSON parseado en vez de raw body.
- Se usa verify token en vez de app secret.
- Proxy modifica body.

Accion:

- Capturar raw body.
- Comparar con timing safe.
- Revisar App Secret.

#### 15.5 Media No Descargable

Causas:

- URL privada.
- URL firmada expirada.
- Redireccion no soportada.
- Content-Type incorrecto.
- Archivo muy grande.

Accion:

- Usar media upload.
- Aumentar expiracion de URL.
- Validar MIME type y tamano.

#### 15.6 Plantilla Rechazada O No Disponible

Causas:

- Nombre incorrecto.
- Idioma incorrecto.
- Estado no aprobado.
- Variables incompletas.

Accion:

- Sincronizar plantillas.
- Validar antes de enviar.

### 16. Reintentos

#### 16.1 Webhooks Entrantes

Meta puede reintentar si el endpoint no responde correctamente.

Reglas internas:

- Endpoint debe responder `200 OK` rapido tras validar y encolar.
- Usar idempotencia por `provider_message_id` o ID de evento.
- No procesar dos veces el mismo mensaje.

Llave sugerida:

```txt
tenant_id + provider + provider_message_id + event_type
```

#### 16.2 Envios Salientes

Usar cola `whatsapp.outbound`.

Politica:

```txt
attempts: 3
backoff: exponential
retry only if retryable
dead-letter on final failure
```

Errores retryable:

```txt
timeouts
5xx
rate limit temporal
network errors
```

Errores no retryable:

```txt
token invalido
plantilla rechazada
numero invalido
permiso insuficiente
payload invalido
```

### 17. Seguridad

Controles obligatorios:

- HTTPS obligatorio.
- Validacion de firma en POST webhook.
- Verify token robusto y no predecible.
- Access tokens en Secret Manager.
- Rotacion de tokens.
- RBAC para envio manual y plantillas.
- Rate limiting por tenant.
- Idempotencia en webhooks y envios.
- Auditoria de mensajes con comprobantes, facturas, pagos o premios.
- Enmascaramiento de documentos y saldos.
- URLs firmadas para documentos.
- No loguear access tokens ni payloads con datos sensibles sin redaccion.

### 18. Estructura De Tablas Relevantes

```txt
whatsapp_accounts
  id
  tenant_id
  waba_id
  phone_number_id
  display_phone
  status
  graph_api_version

whatsapp_webhook_events
  id
  tenant_id
  provider_event_id
  event_type
  payload
  signature_valid
  processed_at
  created_at

messages
  id
  tenant_id
  conversation_id
  provider_message_id
  direction
  type
  body
  status
  metadata

message_attachments
  id
  tenant_id
  message_id
  storage_key
  mime_type
  file_name
  size_bytes

whatsapp_templates
  id
  tenant_id
  external_template_id
  name
  language
  category
  status
  body
  variables
```

### 19. Flujo Completo De Conversacion

#### Caso: Cliente pide comprobante

```txt
1. Cliente escribe: "no me llego el comprobante".
2. Meta envia webhook POST con mensaje entrante.
3. SaaS valida firma.
4. SaaS resuelve tenant por phone_number_id.
5. SaaS guarda payload crudo.
6. SaaS verifica idempotencia por wamid.
7. SaaS responde 200 OK.
8. Worker procesa evento.
9. Sistema crea o actualiza contacto.
10. Sistema abre o reutiliza conversacion.
11. Sistema guarda mensaje inbound.
12. IA clasifica intencion: missing_receipt.
13. Sistema valida identidad del cliente.
14. Sistema consulta API interna de comprobantes.
15. Si encuentra comprobante, genera URL firmada o sube PDF a Meta.
16. Sistema encola mensaje outbound tipo document.
17. Worker envia PDF por Cloud API.
18. Meta responde con message id.
19. Sistema actualiza mensaje como sent.
20. Meta envia estados delivered/read.
21. Sistema actualiza estado.
22. Sistema audita consulta y reenvio.
23. Conversacion queda resuelta o esperando confirmacion del cliente.
```

#### Si falla la consulta interna

```txt
1. Registrar integration_event con error.
2. Crear ticket automatico.
3. Responder al cliente con mensaje controlado.
4. Escalar a agente si aplica.
```

#### Si el cliente pide asesor

```txt
1. IA clasifica human_handoff.
2. Conversacion pasa a waiting_agent.
3. Sistema asigna agente o cola.
4. WhatsApp envia confirmacion.
5. Frontend recibe evento realtime.
```

### 20. Payload Canonico Interno Para Envio

Antes de llamar a Meta, usar un payload interno independiente del proveedor.

```json
{
  "tenantId": "uuid",
  "conversationId": "uuid",
  "contactId": "uuid",
  "channel": "whatsapp",
  "to": "573001234567",
  "messageType": "document",
  "body": "Comprobante de tu apuesta",
  "media": {
    "storageKey": "tenant/receipts/123.pdf",
    "mimeType": "application/pdf",
    "fileName": "comprobante-123.pdf"
  },
  "template": null,
  "metadata": {
    "auditReason": "receipt_resend",
    "requestedBy": "agent-id"
  }
}
```

Adaptador Meta lo transforma a:

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001234567",
  "type": "document",
  "document": {
    "link": "https://storage.example.com/signed/tenant/receipts/123.pdf",
    "caption": "Comprobante de tu apuesta",
    "filename": "comprobante-123.pdf"
  }
}
```

### 21. Checklist De Produccion

- App Meta en modo Live.
- WABA vinculado correctamente.
- Numero registrado en Cloud API.
- Token de System User activo.
- Permisos aprobados.
- Webhook HTTPS publico.
- Verificacion GET funcionando.
- Firma POST validada.
- Suscripcion a eventos de mensajes activa.
- Tabla de idempotencia activa.
- Cola inbound/outbound activa.
- Reintentos configurados.
- Dead-letter queue monitoreada.
- Auditoria activa.
- Alertas para fallos de envio.
- Plantillas sincronizadas.
- Pruebas con texto, PDF, imagen, boton y plantilla.

### 22. Fuentes De Referencia

- Meta WhatsApp Cloud API overview: https://developers.facebook.com/docs/whatsapp/cloud-api
- Meta WhatsApp Cloud API webhooks: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks
- Meta messages reference: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
- Meta media reference: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/media
- Meta-hosted WhatsApp Node.js SDK, webhook verification/signature behavior: https://whatsapp.github.io/WhatsApp-Nodejs-SDK/api-reference/webhooks/start/
- Meta-hosted WhatsApp Node.js SDK, document sending: https://whatsapp.github.io/WhatsApp-Nodejs-SDK/api-reference/messages/document/
