# Flujo Completo: No Me Llego El Comprobante

## 1. Objetivo

Permitir que un cliente final solicite por WhatsApp el reenvio de un comprobante de apuesta no recibido. La IA debe identificar la intencion, validar la identidad del cliente, consultar apuestas recientes, permitir seleccionar la apuesta correcta, obtener el comprobante, reenviarlo por WhatsApp, ofrecer reenvio por correo, confirmar recepcion, registrar auditoria y cerrar o escalar el caso.

## 2. Actores

- Cliente final.
- Motor de IA.
- WhatsApp Cloud API.
- Backend SaaS.
- Sistema interno de usuarios/identidad.
- Sistema interno de apuestas.
- Sistema de comprobantes.
- Servicio de correo.
- Agente humano.
- Auditoria.

## 3. Precondiciones

- El tenant tiene WhatsApp Cloud API configurado.
- El numero de WhatsApp esta activo.
- El cliente escribe desde un numero telefonico valido.
- El tenant tiene integraciones activas con sistema de usuarios, apuestas y comprobantes.
- La politica de privacidad y tratamiento de datos permite el reenvio por WhatsApp tras validacion.
- El sistema tiene permisos para consultar apuestas y comprobantes.

## 4. Flujo Conversacional Principal

### 4.1 Inicio

Cliente:

```txt
No me llego el comprobante.
```

IA:

```txt
Puedo ayudarte a reenviar el comprobante. Para proteger tu informacion, primero necesito validar tu identidad.
Por favor indícame tu tipo y numero de documento.
```

### 4.2 Validacion De Identidad

Cliente:

```txt
CC 123456789
```

Sistema:

```txt
Consulta API de identidad usando telefono WhatsApp + documento.
```

IA, si la identidad es valida:

```txt
Gracias. Identidad validada. Voy a consultar tus apuestas recientes para ubicar el comprobante.
```

IA, si requiere segundo factor:

```txt
Necesito una validacion adicional. Te envie un codigo de seguridad. Por favor escribelo aqui para continuar.
```

### 4.3 Consulta De Apuestas Recientes

Sistema:

```txt
Consulta apuestas recientes del cliente validado.
```

IA, si hay apuestas:

```txt
Encontré estas apuestas recientes. Responde con el número de la opción que corresponde:

1. Hoy 10:20 - Chance Dorado - $20.000
2. Ayer 18:45 - Lotería Andina - $15.000
3. 12 May 09:12 - Astro Sol - $8.000
```

Cliente:

```txt
1
```

### 4.4 Obtencion Del Comprobante

Sistema:

```txt
Consulta comprobante de la apuesta seleccionada.
```

IA, si existe comprobante:

```txt
Encontré el comprobante de esa apuesta. Te lo voy a reenviar por este chat.
```

Sistema:

```txt
Obtiene PDF o imagen del comprobante.
Genera URL firmada o sube media a Meta.
Envia documento por WhatsApp.
Registra auditoria.
```

Mensaje WhatsApp con PDF:

```txt
Documento: comprobante-APU-12345.pdf
Caption: Comprobante de tu apuesta seleccionada.
```

### 4.5 Reenvio Opcional Por Correo

IA:

```txt
¿Quieres que tambien lo envie a tu correo registrado?
Responde:
1. Si, enviar al correo registrado
2. No, gracias
```

Cliente:

```txt
1
```

Sistema:

```txt
Consulta correo registrado o usa correo validado.
Envia comprobante por email.
Registra auditoria.
```

IA:

```txt
Listo. Tambien envié el comprobante a tu correo registrado.
```

### 4.6 Confirmacion De Recepcion

IA:

```txt
¿Recibiste el comprobante correctamente?
Responde:
1. Si, recibido
2. No, necesito ayuda
```

Cliente:

```txt
1
```

IA:

```txt
Perfecto. Cierro la solicitud como resuelta. Si necesitas algo mas, puedes escribirme por este mismo chat.
```

Sistema:

```txt
Cierra conversacion o ticket asociado.
Registra auditoria de cierre.
```

## 5. Diagrama Logico Del Flujo

```txt
Cliente WhatsApp
  |
  v
Webhook Meta
  |
  v
Validar firma + idempotencia
  |
  v
Crear/actualizar contacto y conversacion
  |
  v
IA clasifica intencion: resend_receipt
  |
  v
¿Identidad validada?
  | no
  v
Solicitar documento / segundo factor
  |
  v
Validar identidad contra API usuarios
  |
  v
Consultar apuestas recientes
  |
  v
¿Hay apuestas?
  | no
  v
Crear ticket / escalar
  |
  v
Mostrar opciones de apuestas
  |
  v
Cliente selecciona apuesta
  |
  v
Obtener comprobante
  |
  v
¿Existe comprobante?
  | no
  v
Crear ticket / escalar
  |
  v
Enviar comprobante por WhatsApp
  |
  v
¿Desea correo?
  | si
  v
Enviar por correo
  |
  v
Confirmar recepcion
  |
  v
¿Recibido?
  | si -> cerrar
  | no -> escalar
```

## 6. APIs Necesarias

### 6.1 Webhook WhatsApp

```http
POST /api/v1/webhooks/meta/whatsapp
```

Responsabilidad:

- Recibir mensaje del cliente.
- Validar firma.
- Encolar evento.

### 6.2 Clasificacion IA

```http
POST /api/v1/ai/classify
```

Request:

```json
{
  "conversationId": "uuid",
  "message": "No me llego el comprobante"
}
```

Response:

```json
{
  "data": {
    "intent": "resend_receipt",
    "confidence": 0.94,
    "requiresIdentity": "document_verified",
    "requiresHuman": false
  }
}
```

### 6.3 Validar Identidad

```http
POST /api/v1/contacts/{contactId}/verify-identity
```

Request:

```json
{
  "method": "document",
  "documentType": "CC",
  "documentNumber": "123456789",
  "phone": "573001112233"
}
```

Response:

```json
{
  "data": {
    "verified": true,
    "level": "document_verified",
    "customerExternalId": "USR-987"
  }
}
```

### 6.4 Solicitar OTP Opcional

```http
POST /api/v1/contacts/{contactId}/identity-challenges
```

Request:

```json
{
  "channel": "whatsapp",
  "purpose": "resend_receipt"
}
```

Validar OTP:

```http
POST /api/v1/contacts/{contactId}/identity-challenges/{challengeId}/verify
```

### 6.5 Consultar Apuestas Recientes

```http
GET /api/v1/customers/{contactId}/bets?limit=5&from=2026-05-07&to=2026-05-14
```

Response:

```json
{
  "data": [
    {
      "id": "uuid",
      "externalId": "APU-12345",
      "gameName": "Chance Dorado",
      "amount": 20000,
      "currency": "COP",
      "status": "accepted",
      "placedAt": "2026-05-14T10:20:00Z",
      "hasReceipt": true
    }
  ]
}
```

### 6.6 Obtener Comprobante

```http
GET /api/v1/customers/{contactId}/bets/{betId}/receipt
```

Response:

```json
{
  "data": {
    "receiptId": "uuid",
    "externalId": "CMP-7781",
    "fileName": "comprobante-APU-12345.pdf",
    "mimeType": "application/pdf",
    "storageKey": "tenant/receipts/CMP-7781.pdf",
    "downloadUrl": "https://storage.example.com/signed/..."
  }
}
```

### 6.7 Enviar Documento Por WhatsApp

```http
POST /api/v1/conversations/{conversationId}/messages
```

Request:

```json
{
  "type": "document",
  "body": "Comprobante de tu apuesta seleccionada.",
  "attachment": {
    "receiptId": "uuid",
    "fileName": "comprobante-APU-12345.pdf",
    "mimeType": "application/pdf",
    "storageKey": "tenant/receipts/CMP-7781.pdf"
  }
}
```

Internamente se transforma a payload Meta:

```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "573001112233",
  "type": "document",
  "document": {
    "link": "https://storage.example.com/signed/...",
    "caption": "Comprobante de tu apuesta seleccionada.",
    "filename": "comprobante-APU-12345.pdf"
  }
}
```

### 6.8 Enviar Por Correo

```http
POST /api/v1/customers/{contactId}/receipts/{receiptId}/send-email
```

Request:

```json
{
  "email": "correo@cliente.com",
  "useRegisteredEmail": true
}
```

### 6.9 Crear Ticket

```http
POST /api/v1/tickets
```

Request:

```json
{
  "contactId": "uuid",
  "conversationId": "uuid",
  "intent": "resend_receipt",
  "title": "No llego comprobante",
  "description": "No fue posible reenviar comprobante automaticamente.",
  "priority": "medium"
}
```

### 6.10 Auditoria

```http
POST /api/v1/audit-events
```

Eventos auditables:

```txt
ai.intent_detected
identity.verified
bets.recent_queried
receipt.selected
receipt.retrieved
receipt.resent_whatsapp
receipt.resent_email
conversation.resolved
conversation.escalated
ticket.created
```

## 7. Reglas De Negocio

RN-001. La intencion debe clasificarse como `resend_receipt` con confianza minima de 0.85 para ejecutar el flujo automaticamente.

RN-002. El reenvio de comprobante requiere identidad validada al menos como `document_verified`.

RN-003. Si el telefono no coincide con el documento en el sistema interno, no se debe mostrar informacion y se debe escalar.

RN-004. Si el cliente falla la validacion de identidad 3 veces, se bloquea el flujo automatico y se escala a humano.

RN-005. Solo se deben mostrar apuestas del contacto validado.

RN-006. La lista de apuestas debe limitarse por defecto a las ultimas 5 o a un rango configurable.

RN-007. Si hay una sola apuesta reciente con comprobante, el sistema puede ofrecer reenviarla sin pedir seleccion adicional, pero debe confirmar si hay ambiguedad.

RN-008. Si hay multiples apuestas, el cliente debe seleccionar una.

RN-009. El comprobante debe enviarse solo si existe, pertenece al cliente validado y corresponde a la apuesta seleccionada.

RN-010. El PDF debe enviarse mediante URL firmada de corta duracion o media upload a Meta.

RN-011. El reenvio por correo solo debe hacerse al correo registrado o a un correo validado durante el flujo.

RN-012. Toda consulta de apuestas y reenvio de comprobante debe quedar auditado.

RN-013. Si el cliente no confirma recepcion, se debe escalar o crear ticket.

RN-014. Si falla una API interna, se debe crear evento de integracion y responder con mensaje controlado.

RN-015. El agente debe recibir resumen completo si el caso se escala.

RN-016. No se debe exponer documento completo, tokens, URLs internas permanentes ni datos de otros clientes.

## 8. Errores Posibles Y Manejo

### 8.1 Intencion No Clara

Causa:

```txt
Mensaje ambiguo: "no llego"
```

IA:

```txt
¿Te refieres a un comprobante, una factura o un pago?
Responde:
1. Comprobante
2. Factura
3. Pago
```

### 8.2 Identidad No Validada

Causa:

```txt
Documento no coincide con telefono.
```

IA:

```txt
No pude validar la informacion con los datos ingresados. Por seguridad, voy a transferirte con un asesor para revisar el caso.
```

Accion:

```txt
Escalar a humano.
Registrar identity.validation_failed.
```

### 8.3 Cliente No Tiene Apuestas Recientes

IA:

```txt
No encontré apuestas recientes asociadas a tu cuenta en el periodo consultado. Voy a crear un caso para que el equipo lo revise.
```

Accion:

```txt
Crear ticket.
```

### 8.4 Hay Varias Apuestas Y Cliente Responde Opcion Invalida

IA:

```txt
No reconozco esa opcion. Por favor responde con un numero de la lista, por ejemplo 1, 2 o 3.
```

Regla:

```txt
Maximo 2 reintentos. Luego escalar.
```

### 8.5 Comprobante No Existe

IA:

```txt
No encontré un comprobante disponible para esa apuesta. Ya cree un caso para revision y te comparto el numero: {{ticket_id}}.
```

Accion:

```txt
Crear ticket categoria comprobantes.
```

### 8.6 API De Apuestas Caida

IA:

```txt
En este momento no puedo consultar tus apuestas por una indisponibilidad temporal. Cree un caso para revision y un asesor te ayudara.
```

Accion:

```txt
Crear integration_event.
Crear ticket.
Escalar si la indisponibilidad persiste.
```

### 8.7 API De Comprobantes Caida

IA:

```txt
Ya ubique la apuesta, pero no pude obtener el comprobante en este momento. Cree un caso para que el equipo lo reenvie apenas el servicio este disponible.
```

### 8.8 Fallo Envio WhatsApp

IA si todavia se puede responder por texto:

```txt
Tuve un problema enviando el archivo por WhatsApp. Puedo intentar enviarlo por correo registrado o transferirte con un asesor.
```

Accion:

```txt
Reintentar segun politica.
Ofrecer correo.
Escalar si falla definitivamente.
```

### 8.9 Correo No Registrado

IA:

```txt
No tengo un correo registrado para tu cuenta. Si deseas enviarlo por correo, primero debe validarlo un asesor.
```

Accion:

```txt
No aceptar correo libre sin validacion, salvo politica del tenant.
```

### 8.10 Cliente No Confirma Recepcion

IA:

```txt
No recibi confirmacion. Dejare el caso abierto por si necesitas ayuda adicional.
```

Accion:

```txt
Conversacion queda pending_customer o ticket abierto.
```

## 9. Mensajes Para El Usuario

### 9.1 Deteccion Inicial

```txt
Puedo ayudarte a reenviar el comprobante. Para proteger tu informacion, primero necesito validar tu identidad.
```

### 9.2 Solicitud Documento

```txt
Indícame tu tipo y numero de documento. Ejemplo: CC 123456789.
```

### 9.3 Identidad Validada

```txt
Gracias. Identidad validada. Voy a consultar tus apuestas recientes.
```

### 9.4 Seleccion De Apuesta

```txt
Encontré estas apuestas recientes. Responde con el número de la apuesta que quieres consultar:

{{options}}
```

### 9.5 Comprobante Encontrado

```txt
Encontré el comprobante de esa apuesta. Te lo voy a reenviar por este chat.
```

### 9.6 Comprobante Enviado

```txt
Listo, te envié el comprobante por WhatsApp.
```

### 9.7 Oferta De Correo

```txt
¿Quieres que tambien lo envie a tu correo registrado?
1. Si
2. No
```

### 9.8 Confirmacion De Recepcion

```txt
¿Recibiste el comprobante correctamente?
1. Si, recibido
2. No, necesito ayuda
```

### 9.9 Cierre

```txt
Perfecto. Cierro la solicitud como resuelta. Si necesitas algo mas, puedes escribirme por este mismo chat.
```

### 9.10 Escalamiento

```txt
Voy a transferirte con un asesor. Ya deje registrado el contexto para que no tengas que repetir la informacion.
```

## 10. Datos De Auditoria

Cada evento debe registrar:

```txt
tenant_id
conversation_id
contact_id
actor_type
actor_user_id nullable
action
entity_type
entity_id
correlation_id
ip_address si aplica
metadata redactada
created_at
```

Metadata sugerida:

```json
{
  "intent": "resend_receipt",
  "confidence": 0.94,
  "identityLevel": "document_verified",
  "betExternalId": "APU-12345",
  "receiptExternalId": "CMP-7781",
  "deliveryChannel": "whatsapp",
  "emailSent": true,
  "result": "success"
}
```

No auditar:

```txt
documento completo
access tokens
URL firmada completa si contiene credenciales temporales
contenido completo del PDF
```

## 11. Estados Del Caso

```txt
started
waiting_identity
identity_failed
querying_bets
waiting_bet_selection
retrieving_receipt
sending_whatsapp
offering_email
sending_email
waiting_confirmation
resolved
escalated
ticket_created
failed
```

## 12. Criterios De Aceptacion

CA-001. Dado que el cliente escribe "No me llego el comprobante", cuando la IA procesa el mensaje, entonces debe clasificar la intencion como `resend_receipt`.

CA-002. Dado que el cliente no esta validado, cuando solicita comprobante, entonces el sistema debe pedir validacion de identidad antes de consultar apuestas.

CA-003. Dado que la identidad es valida, cuando se ejecuta el flujo, entonces el sistema debe consultar apuestas recientes del cliente validado.

CA-004. Dado que existen varias apuestas recientes, cuando se muestran al cliente, entonces debe poder seleccionar una opcion numerica.

CA-005. Dado que el cliente selecciona una apuesta valida, cuando existe comprobante, entonces el sistema debe obtenerlo y enviarlo por WhatsApp.

CA-006. Dado que el comprobante fue enviado por WhatsApp, cuando el cliente acepta correo, entonces el sistema debe enviarlo tambien al correo registrado o validado.

CA-007. Dado que el comprobante fue reenviado, cuando el cliente confirma recepcion, entonces el sistema debe cerrar el caso como resuelto.

CA-008. Dado que el cliente no confirma recepcion o pide ayuda, entonces el sistema debe escalar a agente o crear ticket.

CA-009. Dado que la API de apuestas o comprobantes falla, entonces el sistema debe crear evento de integracion, informar al cliente y crear ticket.

CA-010. Dado cualquier reenvio de comprobante, entonces debe registrarse auditoria con actor, cliente, apuesta, comprobante, canal y resultado.

CA-011. Dado un fallo de validacion de identidad, entonces el sistema no debe mostrar apuestas ni comprobantes.

CA-012. Dado un evento duplicado de WhatsApp, entonces el sistema no debe duplicar conversacion, ticket ni reenvio.

CA-013. Dado que el comprobante pertenece a otro cliente, entonces el sistema debe bloquear el reenvio y escalar como posible incidente de seguridad.

CA-014. Dado que el flujo se escala a humano, entonces el agente debe recibir resumen con intencion, validacion, apuestas consultadas, errores y siguiente accion recomendada.
