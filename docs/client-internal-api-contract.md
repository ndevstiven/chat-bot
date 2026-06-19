# Contrato De APIs Del Cliente

## Integracion con plataforma SaaS de atencion al cliente

### 1. Objetivo

Definir las APIs REST que debe exponer el sistema del cliente para que la plataforma SaaS pueda consultar usuarios, validar identidad, consultar saldos, apuestas, comprobantes, facturas, pagos, premios y crear tickets o casos en sistemas internos.

Estas APIs son consumidas por el middleware de integracion del SaaS. Deben ser seguras, auditables, idempotentes cuando aplique y tener respuestas consistentes.

### 2. Convenciones Generales

#### 2.1 Base URL

```txt
https://api.cliente.com/customer-support/v1
```

#### 2.2 Headers Requeridos

```txt
Authorization: Bearer <access_token>
Content-Type: application/json
X-Request-Id: <uuid>
X-Correlation-Id: <uuid>
X-Client-Id: <saas_client_id>
Idempotency-Key: <uuid> cuando aplique
```

#### 2.3 Formato De Respuesta Exitosa

```json
{
  "data": {},
  "meta": {
    "requestId": "uuid",
    "timestamp": "2026-05-14T10:00:00Z"
  }
}
```

#### 2.4 Formato De Error

```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "Usuario no encontrado",
    "details": {},
    "requestId": "uuid",
    "timestamp": "2026-05-14T10:00:00Z"
  }
}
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

#### POST /auth/token

Obtiene token de acceso para integracion server-to-server.

Metodo:

```txt
POST
```

URL:

```txt
/auth/token
```

Request:

```json
{
  "grantType": "client_credentials",
  "clientId": "saas-platform",
  "clientSecret": "secret",
  "scope": "support.read support.write"
}
```

Response:

```json
{
  "data": {
    "accessToken": "eyJhbGciOi...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "scope": "support.read support.write"
  }
}
```

Errores:

```txt
400 INVALID_GRANT_TYPE
401 INVALID_CLIENT
403 INVALID_SCOPE
429 RATE_LIMITED
```

Reglas:

- Usar OAuth2 Client Credentials o mecanismo equivalente.
- Token de corta duracion.
- Rotacion de secretos.
- No retornar refresh token para integracion server-to-server salvo acuerdo explicito.

### 4. Envio De OTP

#### POST /identity/otp/send

Envia OTP para validacion reforzada.

Request:

```json
{
  "phone": "573001112233",
  "documentType": "CC",
  "documentNumber": "123456789",
  "purpose": "RESEND_RECEIPT",
  "channel": "WHATSAPP"
}
```

Response:

```json
{
  "data": {
    "challengeId": "otp_123",
    "expiresIn": 300,
    "deliveryChannel": "WHATSAPP",
    "maskedDestination": "+57 *** *** 2233"
  }
}
```

Errores:

```txt
400 INVALID_PHONE
404 USER_NOT_FOUND
409 USER_BLOCKED
422 OTP_NOT_ALLOWED
429 OTP_RATE_LIMITED
503 OTP_PROVIDER_UNAVAILABLE
```

Reglas:

- Limitar cantidad de OTP por usuario y ventana de tiempo.
- No revelar si el documento existe si la politica de seguridad lo prohibe.
- Registrar evento de seguridad.

### 5. Verificacion De OTP

#### POST /identity/otp/verify

Verifica OTP.

Request:

```json
{
  "challengeId": "otp_123",
  "code": "839201",
  "phone": "573001112233",
  "documentType": "CC",
  "documentNumber": "123456789"
}
```

Response:

```json
{
  "data": {
    "verified": true,
    "verificationLevel": "STRONG",
    "customerId": "USR-987",
    "verifiedAt": "2026-05-14T10:05:00Z"
  }
}
```

Errores:

```txt
400 INVALID_CODE_FORMAT
404 CHALLENGE_NOT_FOUND
409 CHALLENGE_EXPIRED
422 INVALID_CODE
423 CHALLENGE_LOCKED
429 TOO_MANY_ATTEMPTS
```

Reglas:

- Invalidar OTP tras uso exitoso.
- Bloquear challenge tras maximo de intentos.
- Responder sin exponer el valor correcto.

### 6. Consulta De Usuario

#### GET /users/lookup

Busca usuario por telefono y/o documento.

Query params:

```txt
phone=573001112233
documentType=CC
documentNumber=123456789
```

Response:

```json
{
  "data": {
    "customerId": "USR-987",
    "fullName": "Mariana Rios",
    "phone": "573001112233",
    "email": "m***@correo.com",
    "documentType": "CC",
    "documentNumberMasked": "****6789",
    "status": "ACTIVE",
    "identityMatch": true,
    "requiresStrongVerification": true,
    "createdAt": "2024-01-10T12:00:00Z"
  }
}
```

Errores:

```txt
400 INVALID_QUERY
404 USER_NOT_FOUND
409 MULTIPLE_USERS_FOUND
423 USER_LOCKED
503 USER_SERVICE_UNAVAILABLE
```

Reglas:

- No retornar documento completo.
- Si hay multiples coincidencias, retornar error y escalar.
- `identityMatch` debe indicar si telefono y documento corresponden al mismo usuario.

### 7. Consulta De Saldo

#### GET /users/{customerId}/balance

Consulta saldo disponible.

Response:

```json
{
  "data": {
    "customerId": "USR-987",
    "availableBalance": 184200.0,
    "blockedBalance": 0.0,
    "currency": "COP",
    "updatedAt": "2026-05-14T10:10:00Z"
  }
}
```

Errores:

```txt
400 INVALID_CUSTOMER_ID
401 UNAUTHORIZED
403 INSUFFICIENT_SCOPE
404 USER_NOT_FOUND
423 USER_BLOCKED
503 BALANCE_SERVICE_UNAVAILABLE
```

Reglas:

- Requiere scope `support.balance.read`.
- Solo debe consultarse despues de identidad fuerte en el SaaS.
- Registrar auditoria en el sistema del cliente si es posible.

### 8. Consulta De Apuestas

#### GET /users/{customerId}/bets

Consulta apuestas recientes.

Query params:

```txt
from=2026-05-01
to=2026-05-14
limit=10
status=ACCEPTED
```

Response:

```json
{
  "data": [
    {
      "betId": "BET-123",
      "externalId": "APU-12345",
      "gameName": "Chance Dorado",
      "gameType": "LOTTERY",
      "amount": 20000.0,
      "currency": "COP",
      "status": "ACCEPTED",
      "channel": "WEB",
      "placedAt": "2026-05-14T10:20:00Z",
      "hasReceipt": true
    }
  ],
  "meta": {
    "total": 1,
    "limit": 10
  }
}
```

Errores:

```txt
400 INVALID_DATE_RANGE
404 USER_NOT_FOUND
422 DATE_RANGE_TOO_LARGE
503 BETS_SERVICE_UNAVAILABLE
```

Reglas:

- Limitar rango maximo permitido.
- Ordenar por `placedAt` descendente.
- No retornar apuestas de otro usuario.

### 9. Consulta De Comprobantes

#### GET /users/{customerId}/receipts

Consulta comprobantes asociados al usuario.

Query params:

```txt
from=2026-05-01
to=2026-05-14
betId=BET-123
limit=10
```

Response:

```json
{
  "data": [
    {
      "receiptId": "REC-7781",
      "betId": "BET-123",
      "externalId": "CMP-7781",
      "status": "ISSUED",
      "amount": 20000.0,
      "currency": "COP",
      "issuedAt": "2026-05-14T10:21:00Z",
      "fileName": "comprobante-APU-12345.pdf",
      "mimeType": "application/pdf",
      "downloadAvailable": true
    }
  ]
}
```

Errores:

```txt
400 INVALID_QUERY
404 USER_NOT_FOUND
404 RECEIPT_NOT_FOUND
503 RECEIPTS_SERVICE_UNAVAILABLE
```

### 10. Reenvio De Comprobantes

#### POST /users/{customerId}/receipts/{receiptId}/resend

Solicita reenvio de comprobante por canal definido.

Request:

```json
{
  "channel": "EMAIL",
  "email": "correo@cliente.com",
  "reason": "CUSTOMER_REQUEST",
  "requestedBy": {
    "system": "support-saas",
    "agentId": "agent-123"
  }
}
```

Response:

```json
{
  "data": {
    "resendId": "RS-1001",
    "receiptId": "REC-7781",
    "channel": "EMAIL",
    "status": "QUEUED",
    "sentTo": "m***@correo.com",
    "createdAt": "2026-05-14T10:25:00Z"
  }
}
```

Errores:

```txt
400 INVALID_CHANNEL
400 INVALID_EMAIL
403 RESEND_NOT_ALLOWED
404 RECEIPT_NOT_FOUND
409 RECEIPT_NOT_ISSUED
429 RESEND_RATE_LIMITED
503 NOTIFICATION_SERVICE_UNAVAILABLE
```

Reglas:

- Reenvio por correo libre debe requerir correo validado o politica explicita.
- Reenvio debe ser idempotente con `Idempotency-Key`.
- Registrar auditoria interna.

### 11. Consulta De Facturas

#### GET /users/{customerId}/invoices

Query params:

```txt
from=2026-05-01
to=2026-05-14
invoiceNumber=FV-123
limit=10
```

Response:

```json
{
  "data": [
    {
      "invoiceId": "INV-5510",
      "invoiceNumber": "FV-123",
      "status": "ISSUED",
      "amount": 14500.0,
      "currency": "COP",
      "issuedAt": "2026-05-13T16:02:00Z",
      "fileName": "factura-FV-123.pdf",
      "mimeType": "application/pdf",
      "downloadAvailable": true
    }
  ]
}
```

Errores:

```txt
400 INVALID_QUERY
404 USER_NOT_FOUND
404 INVOICE_NOT_FOUND
503 BILLING_SERVICE_UNAVAILABLE
```

### 12. Reenvio De Facturas

#### POST /users/{customerId}/invoices/{invoiceId}/resend

Request:

```json
{
  "channel": "EMAIL",
  "email": "correo@cliente.com",
  "reason": "CUSTOMER_REQUEST",
  "requestedBy": {
    "system": "support-saas",
    "agentId": "agent-123"
  }
}
```

Response:

```json
{
  "data": {
    "resendId": "RS-2001",
    "invoiceId": "INV-5510",
    "channel": "EMAIL",
    "status": "QUEUED",
    "sentTo": "m***@correo.com",
    "createdAt": "2026-05-14T10:30:00Z"
  }
}
```

Errores:

```txt
400 INVALID_CHANNEL
400 INVALID_EMAIL
403 RESEND_NOT_ALLOWED
404 INVOICE_NOT_FOUND
409 INVOICE_NOT_ISSUED
429 RESEND_RATE_LIMITED
503 BILLING_SERVICE_UNAVAILABLE
```

### 13. Consulta De Premios

#### GET /users/{customerId}/prizes

Query params:

```txt
status=PENDING
from=2026-05-01
to=2026-05-14
limit=10
```

Response:

```json
{
  "data": [
    {
      "prizeId": "PRZ-2040",
      "externalId": "PRIZE-123",
      "betId": "BET-123",
      "amount": 52000.0,
      "currency": "COP",
      "status": "PENDING",
      "awardedAt": "2026-05-14T11:00:00Z",
      "expiresAt": "2026-06-14T23:59:59Z",
      "claimInstructions": "Disponible para cobro en puntos autorizados."
    }
  ]
}
```

Errores:

```txt
400 INVALID_QUERY
404 USER_NOT_FOUND
503 PRIZES_SERVICE_UNAVAILABLE
```

Reglas:

- Requiere scope `support.prizes.read`.
- No debe retornar premios de otros clientes.
- Si el premio requiere accion presencial, retornar instrucciones.

### 14. Consulta De Pagos

#### GET /users/{customerId}/payments

Query params:

```txt
status=PENDING
from=2026-05-01
to=2026-05-14
limit=10
```

Response:

```json
{
  "data": [
    {
      "paymentId": "PAY-3001",
      "externalId": "PAY-EXT-998",
      "amount": 100000.0,
      "currency": "COP",
      "method": "BANK_TRANSFER",
      "status": "PENDING",
      "requestedAt": "2026-05-14T09:10:00Z",
      "paidAt": null,
      "estimatedPaymentAt": "2026-05-14T18:00:00Z",
      "failureReason": null
    }
  ]
}
```

Errores:

```txt
400 INVALID_QUERY
404 USER_NOT_FOUND
503 PAYMENTS_SERVICE_UNAVAILABLE
```

Reglas:

- Requiere scope `support.payments.read`.
- Si un pago esta fallido, debe retornar `failureReason` normalizado si existe.
- No exponer datos bancarios completos.

### 15. Creacion De Tickets

#### POST /tickets

Crea ticket en sistema interno del cliente si el cliente requiere que el caso tambien viva en su mesa o CRM.

Request:

```json
{
  "customerId": "USR-987",
  "source": "WHATSAPP",
  "category": "MISSING_RECEIPT",
  "priority": "MEDIUM",
  "title": "No llego comprobante",
  "description": "Cliente solicita reenvio de comprobante de apuesta APU-12345.",
  "externalConversationId": "CON-1048",
  "externalTicketId": "TCK-901",
  "metadata": {
    "betId": "BET-123",
    "receiptId": "REC-7781"
  }
}
```

Response:

```json
{
  "data": {
    "ticketId": "CLI-TCK-5001",
    "status": "OPEN",
    "priority": "MEDIUM",
    "createdAt": "2026-05-14T10:35:00Z"
  }
}
```

Errores:

```txt
400 INVALID_CATEGORY
400 INVALID_PRIORITY
404 USER_NOT_FOUND
409 DUPLICATE_TICKET
422 TICKET_CREATION_NOT_ALLOWED
503 TICKET_SERVICE_UNAVAILABLE
```

Reglas:

- Debe soportar `Idempotency-Key`.
- Debe aceptar ID externo del SaaS para trazabilidad.
- Si ya existe ticket equivalente, retornar `409 DUPLICATE_TICKET` o el ticket existente segun acuerdo.

### 16. Codigos De Error Canonicos

```txt
INVALID_REQUEST
INVALID_TOKEN
INVALID_SCOPE
USER_NOT_FOUND
USER_BLOCKED
USER_LOCKED
MULTIPLE_USERS_FOUND
IDENTITY_MISMATCH
OTP_NOT_ALLOWED
OTP_RATE_LIMITED
CHALLENGE_EXPIRED
INVALID_CODE
BALANCE_SERVICE_UNAVAILABLE
BETS_SERVICE_UNAVAILABLE
RECEIPTS_SERVICE_UNAVAILABLE
BILLING_SERVICE_UNAVAILABLE
PRIZES_SERVICE_UNAVAILABLE
PAYMENTS_SERVICE_UNAVAILABLE
TICKET_SERVICE_UNAVAILABLE
RECEIPT_NOT_FOUND
INVOICE_NOT_FOUND
RESEND_NOT_ALLOWED
RESEND_RATE_LIMITED
DUPLICATE_TICKET
RATE_LIMITED
INTERNAL_ERROR
SERVICE_UNAVAILABLE
```

### 17. Reglas De Seguridad

#### 17.1 Transporte

- HTTPS obligatorio con TLS moderno.
- No permitir HTTP plano.
- Certificados validos y rotacion controlada.

#### 17.2 Autenticacion Y Autorizacion

- OAuth2 Client Credentials o mTLS + token.
- Scopes por dominio:

```txt
support.users.read
support.identity.verify
support.balance.read
support.bets.read
support.receipts.read
support.receipts.resend
support.invoices.read
support.invoices.resend
support.prizes.read
support.payments.read
support.tickets.write
```

#### 17.3 Proteccion De Datos

- No retornar documento completo.
- No retornar datos bancarios completos.
- Enmascarar email y telefono cuando aplique.
- No incluir tokens, secretos o URLs internas en errores.
- Registrar auditoria interna de consultas sensibles.

#### 17.4 Idempotencia

Obligatoria en:

```txt
POST /identity/otp/send
POST /users/{customerId}/receipts/{receiptId}/resend
POST /users/{customerId}/invoices/{invoiceId}/resend
POST /tickets
```

#### 17.5 Rate Limiting

Aplicar limites por:

- Client ID.
- IP origen.
- Endpoint.
- Usuario/documento en OTP.

#### 17.6 Auditoria

Registrar:

```txt
client_id
scope
customer_id
operation
request_id
correlation_id
timestamp
result
error_code
```

#### 17.7 Red De Confianza

Recomendado:

- IP allowlist del SaaS.
- mTLS para integraciones criticas.
- WAF/API Gateway.
- Deteccion de anomalias.

### 18. Timeouts Y SLA Tecnico

Sugerencias:

```txt
/auth/token: 2s
/identity/otp/*: 5s
/users/lookup: 3s
/balance: 3s
/bets: 5s
/receipts: 5s
/invoices: 5s
/payments: 5s
/prizes: 5s
/tickets: 5s
```

Si el sistema no puede responder dentro del timeout, debe retornar `503 SERVICE_UNAVAILABLE` o el SaaS debe cortar la llamada y crear evento de integracion.

### 19. Criterios De Aceptacion De Integracion

- El SaaS puede obtener token usando client credentials.
- El SaaS puede enviar y verificar OTP.
- El SaaS puede buscar usuario por telefono/documento sin recibir documento completo.
- El SaaS puede consultar saldo solo con scope valido.
- El SaaS puede consultar apuestas recientes con rango limitado.
- El SaaS puede consultar comprobantes y reenviarlos con idempotencia.
- El SaaS puede consultar facturas y reenviarlas con idempotencia.
- El SaaS puede consultar premios pendientes.
- El SaaS puede consultar pagos y su estado.
- El SaaS puede crear tickets con trazabilidad externa.
- Todas las respuestas de error usan formato canonico.
- Todas las consultas sensibles quedan auditadas por el cliente.
- Ningun endpoint retorna datos de otro usuario.
- La integracion soporta correlation ID end-to-end.
