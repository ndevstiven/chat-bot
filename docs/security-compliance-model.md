# Modelo De Seguridad Y Cumplimiento

## Plataforma web con datos sensibles de usuarios, apuestas, premios, facturas y comprobantes

### 1. Objetivo

Definir el modelo de seguridad, privacidad y cumplimiento para una plataforma SaaS de atencion al cliente que procesa datos personales, conversaciones, apuestas, saldos, premios, pagos, facturas, comprobantes y documentos adjuntos.

El modelo busca proteger confidencialidad, integridad, disponibilidad, trazabilidad y cumplimiento regulatorio.

### 2. Principios De Seguridad

- Zero trust entre usuarios, servicios e integraciones.
- Minimo privilegio.
- Defensa en profundidad.
- Seguridad por defecto.
- Trazabilidad obligatoria.
- Cifrado en transito y en reposo.
- Aislamiento estricto por tenant.
- Validacion fuerte antes de exponer datos sensibles.
- No confiar en entradas de usuarios, IA, webhooks o APIs externas.
- Cumplimiento demostrable mediante auditoria.

### 3. Clasificacion De Datos

#### 3.1 Publicos

```txt
Nombre comercial del tenant.
Estado publico de canales.
Textos generales de ayuda.
```

#### 3.2 Internos

```txt
Configuraciones operativas.
Metricas agregadas.
Estados de colas.
```

#### 3.3 Confidenciales

```txt
Conversaciones.
Tickets.
Plantillas.
Segmentos.
Correos parcialmente visibles.
Telefonos.
```

#### 3.4 Sensibles

```txt
Documento de identidad.
Saldo.
Apuestas.
Premios.
Pagos.
Facturas.
Comprobantes.
Evidencias.
Datos bancarios.
Tokens.
Credenciales.
```

Regla: los datos sensibles requieren permisos especificos, identidad validada, auditoria y enmascaramiento por defecto.

### 4. Autenticacion

#### 4.1 Usuarios Internos

Mecanismo recomendado:

```txt
OIDC/OAuth2 corporativo si existe proveedor del cliente.
JWT access token de corta duracion.
Refresh token rotativo.
Sesiones revocables.
```

Politicas:

- Access token maximo 15 minutos.
- Refresh token entre 7 y 30 dias segun perfil.
- Rotacion de refresh token en cada uso.
- Revocacion por logout, cambio de password o riesgo.
- Bloqueo temporal por intentos fallidos.
- Deteccion de login anomalo.

#### 4.2 Integraciones Server-To-Server

Mecanismos permitidos:

- OAuth2 Client Credentials.
- mTLS para integraciones criticas.
- API Gateway con client ID y scopes.
- IP allowlist.

Reglas:

- No usar tokens personales.
- Tokens de corta duracion.
- Secretos rotados periodicamente.
- Scopes por dominio.

### 5. MFA

#### 5.1 Usuarios Obligados

MFA obligatorio para:

- Superadmin SaaS.
- Administrador tenant.
- Supervisor.
- Usuarios con permisos de auditoria.
- Usuarios con permisos de integraciones.
- Usuarios con permisos de pagos, premios o saldos.

#### 5.2 Metodos Permitidos

Preferidos:

```txt
TOTP app.
WebAuthn/FIDO2.
Push corporativo.
```

Aceptable con restricciones:

```txt
OTP por email.
OTP por SMS solo si no hay alternativa y con controles antifraude.
```

#### 5.3 Eventos Que Requieren Reautenticacion

- Cambiar roles/permisos.
- Actualizar credenciales de integraciones.
- Exportar auditoria.
- Consultar datos masivos.
- Aprobar reclamos monetarios.
- Desactivar MFA.
- Lanzar campanas masivas.

### 6. Roles Y Permisos

#### 6.1 Modelo RBAC + Permisos Granulares

Roles base:

```txt
superadmin
tenant_admin
supervisor
agent
auditor
analyst
integration_admin
campaign_manager
```

Permisos criticos:

```txt
contacts.read
contacts.read_sensitive
conversations.read
conversations.reply
conversations.assign
tickets.create
tickets.resolve
customers.balance.read
customers.bets.read
customers.prizes.read
customers.payments.read
receipts.resend
invoices.resend
claims.approve
campaigns.launch
integrations.manage
roles.manage
audit.read
exports.create
```

#### 6.2 Reglas

- El frontend no es fuente de autorizacion.
- Todo endpoint debe validar permisos en backend.
- Toda consulta sensible debe validar identidad del cliente y permiso del agente.
- Usuarios tenant no pueden acceder a datos de otro tenant.
- Superadmin SaaS no debe ver datos sensibles de clientes salvo modo soporte autorizado y auditado.

### 7. Cifrado

#### 7.1 En Transito

- TLS 1.2 minimo, TLS 1.3 recomendado.
- HSTS.
- mTLS para integraciones internas criticas.
- Certificados gestionados y rotados.

#### 7.2 En Reposo

- Cifrado de discos/volumenes.
- PostgreSQL cifrado por proveedor cloud.
- Object storage cifrado.
- Backups cifrados.
- Redis con TLS si aplica.

#### 7.3 Cifrado A Nivel De Campo

Aplicar a:

```txt
document_number
integration_credentials
tokens
datos bancarios parciales
secretos de canales
```

Preferencia:

- Guardar hash para busqueda.
- Guardar valor enmascarado para UI.
- Cifrar valor completo solo si es estrictamente necesario.

Ejemplo:

```txt
document_number_hash = HMAC_SHA256(document, tenant_pepper)
document_number_masked = ****6789
document_number_encrypted = opcional
```

### 8. Proteccion De APIs

#### 8.1 Controles Globales

- API Gateway.
- WAF.
- Rate limiting por IP, usuario y tenant.
- Validacion de DTO.
- Sanitizacion.
- CORS restrictivo.
- Headers de seguridad.
- Limite de payload.
- Correlation ID.
- Idempotency-Key en operaciones repetibles.
- Timeout por request.

#### 8.2 Proteccion Contra Abuso

- Rate limiting especial para login, OTP y webhooks.
- Deteccion de scraping en listados.
- Bloqueo de exportaciones masivas no autorizadas.
- Alertas por picos de consultas sensibles.

#### 8.3 Errores Seguros

Los errores no deben exponer:

- Stack trace.
- SQL.
- Tokens.
- URLs firmadas.
- Datos personales completos.
- Nombres internos de infraestructura.

Formato:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "No tienes permisos para realizar esta accion",
    "requestId": "uuid"
  }
}
```

### 9. Validacion De Webhooks

#### 9.1 WhatsApp Meta

Controles:

- Verificacion GET con token robusto.
- Validacion `X-Hub-Signature-256` con App Secret.
- Uso de raw body.
- Comparacion `timingSafeEqual`.
- Idempotencia por `provider_message_id`.
- Rechazo de payloads sin firma en produccion.
- Registro de evento crudo con redaccion si aplica.

#### 9.2 Reglas

- No ejecutar logica pesada en request webhook.
- Responder rapido.
- Encolar procesamiento.
- Detectar replay.
- Validar tenant por `phone_number_id`.
- No confiar en campos de texto del usuario.

### 10. Logs

#### 10.1 Logs Tecnicos

Registrar:

```txt
request_id
correlation_id
tenant_id
user_id
endpoint
status_code
duration_ms
error_code
integration
job_id
```

No registrar:

```txt
tokens
passwords
OTP
documentos completos
URLs firmadas completas
PDF binario
datos bancarios
respuestas completas de IA con PII
```

#### 10.2 Redaccion De Logs

Campos a redactar:

```txt
authorization
cookie
password
clientSecret
accessToken
refreshToken
otp
documentNumber
bankAccount
signedUrl
```

#### 10.3 Retencion

Sugerencia:

```txt
Logs tecnicos: 90 a 180 dias.
Logs de seguridad: 1 a 5 anos segun regulacion.
Auditoria sensible: minimo 5 anos o segun norma aplicable.
```

### 11. Auditoria

#### 11.1 Eventos Obligatorios

```txt
auth.login
auth.failed_login
auth.logout
mfa.enabled
mfa.disabled
role.updated
permission.updated
contact.sensitive_viewed
balance.queried
bets.queried
prizes.queried
payments.queried
receipt.resent
invoice.resent
claim.created
claim.approved
ticket.closed
campaign.launched
integration.credentials_updated
webhook.signature_failed
ai.guardrail_blocked
ai.handoff_triggered
```

#### 11.2 Propiedades

```txt
id
tenant_id
actor_type
actor_user_id
action
entity_type
entity_id
request_id
correlation_id
ip_address
user_agent
metadata_redacted
created_at
```

#### 11.3 Reglas

- Append-only.
- No editable por usuarios operativos.
- Exportacion solo con permiso.
- Metadata redactada.
- Correlation ID end-to-end.
- Alertas para acciones sensibles inusuales.

### 12. Proteccion De Datos Personales

#### 12.1 Minimizacion

- Solicitar solo datos necesarios.
- No pedir documento si el caso no lo requiere.
- No mostrar informacion historica innecesaria.
- No enviar datos sensibles a IA si no son necesarios.

#### 12.2 Enmascaramiento

Ejemplos:

```txt
Documento: ****6789
Telefono: +57 *** *** 2233
Email: m***@correo.com
Cuenta bancaria: ****1234
```

#### 12.3 Derechos Del Titular

Debe existir soporte para:

- Consulta.
- Rectificacion.
- Supresion cuando aplique.
- Revocatoria de consentimiento.
- Exportacion de datos cuando aplique.

#### 12.4 Retencion

Definir por tipo:

```txt
Conversaciones.
Tickets.
Comprobantes.
Facturas.
Auditoria.
Logs tecnicos.
Adjuntos.
```

La retencion debe considerar normas de juegos de suerte y azar, tributarias, consumidor y proteccion de datos.

### 13. Manejo De Documentos PDF

Documentos:

- Comprobantes.
- Facturas.
- Evidencias.
- Soportes de reclamos.

Controles:

- Almacenamiento en object storage cifrado.
- Bucket privado.
- URLs firmadas de corta duracion.
- Validacion de MIME type.
- Validacion de tamano maximo.
- Escaneo antivirus/malware.
- Watermark opcional con fecha y canal.
- Auditoria de descarga, vista y reenvio.
- No exponer rutas internas.
- No adjuntar PDF a logs.

Envio por WhatsApp:

- Validar identidad antes de enviar.
- Validar ownership del documento.
- Usar URL firmada o media upload.
- Registrar `receipt.resent` o `invoice.resent`.

Envio por correo:

- Enviar solo al correo registrado o validado.
- Registrar auditoria.
- Evitar adjuntos si politica exige link seguro.

### 14. Control De Acceso A Saldos Y Premios

#### 14.1 Requisitos

Para consultar saldo, apuestas, pagos o premios:

- Cliente con identidad fuerte.
- Usuario interno con permiso especifico.
- Tenant autorizado.
- Justificacion operacional implicita o explicita.
- Auditoria obligatoria.

#### 14.2 Reglas

- No mostrar saldo en vista general sin accion explicita.
- No cargar premios/pagos automaticamente si el agente no tiene permiso.
- Mostrar datos enmascarados por defecto.
- Requerir reautenticacion para exportacion o consulta masiva.
- Alertar consultas repetitivas o fuera de patron.

#### 14.3 UI/UX Seguridad

- Badge `Dato sensible`.
- Confirmacion antes de revelar.
- Motivo requerido para algunas consultas.
- Timeout de visibilidad para datos sensibles.
- Copy/paste controlado si la politica lo exige.

### 15. Prevencion De Fraude

#### 15.1 Senales De Riesgo

- Multiples intentos fallidos de identidad.
- Un mismo telefono intenta validar varios documentos.
- Un documento intenta validarse desde varios telefonos.
- Solicitudes repetidas de comprobantes o facturas.
- Solicitudes de pagos/premios con urgencia o presion.
- Cambio reciente de datos de contacto.
- IP o dispositivo inusual para agente.
- Agente consulta datos sensibles masivamente.
- Cliente solicita datos de terceros.

#### 15.2 Acciones

```txt
allow
step_up_authentication
limit_information
create_ticket
handoff_to_supervisor
block_flow
security_alert
```

#### 15.3 Score De Riesgo

Variables:

```txt
identity_failures
document_phone_mismatch
recent_contact_change
amount_at_risk
request_frequency
agent_behavior_anomaly
tenant_policy
```

Resultado:

```txt
low
medium
high
critical
```

Regla: riesgo alto o critico bloquea automatizacion y escala a humano autorizado.

### 16. Seguridad De IA

Controles:

- Prompt injection detection.
- No ejecutar acciones criticas solo por salida del modelo.
- Decision engine deterministico.
- Guardrails de entrada y salida.
- Redaccion de PII antes de enviar al modelo si no es necesaria.
- Registro de version de prompt/modelo.
- Escalamiento por baja confianza.
- No usar RAG cross-tenant.

Prohibiciones:

- La IA no aprueba pagos.
- La IA no cambia credenciales.
- La IA no modifica datos personales.
- La IA no revela datos sensibles sin identidad.
- La IA no inventa informacion de APIs.

### 17. Cumplimiento Normativo

Normativas y marcos a considerar segun jurisdiccion:

- Proteccion de datos personales aplicable.
- Regulacion local de juegos de suerte y azar.
- Normativa de consumidor.
- Normativa tributaria/facturacion.
- Requisitos de retencion documental.
- Politicas de Meta WhatsApp Business.
- ISO 27001 como marco de gestion.
- SOC 2 si el SaaS busca clientes empresariales.
- PCI DSS si se procesan datos de tarjetas, idealmente evitar procesarlos directamente.

#### 17.1 Controles De Cumplimiento

- Registro de consentimiento.
- Retencion configurable.
- Derecho de acceso/supresion cuando aplique.
- Auditoria exportable.
- Segregacion de funciones.
- Gestion de proveedores.
- Evaluacion de impacto de datos.
- Plan de respuesta a incidentes.

### 18. Gestion De Secretos

Secretos:

```txt
JWT secrets
Meta access tokens
Meta app secrets
API client secrets
DB credentials
Redis credentials
Storage keys
AI provider keys
```

Reglas:

- Secret Manager.
- Rotacion programada.
- Acceso por workload identity si cloud lo permite.
- Nunca en repositorio.
- Nunca en logs.
- Separacion por ambiente.

### 19. Backups Y Continuidad

Controles:

- Backups cifrados.
- Pruebas de restauracion.
- RPO/RTO definidos.
- Replicas si aplica.
- Plan de continuidad.
- Runbook de incidente.

Sugerencia inicial:

```txt
RPO: 15 minutos a 1 hora.
RTO: 4 horas para MVP productivo.
```

### 20. Respuesta A Incidentes

Fases:

```txt
Deteccion
Contencion
Erradicacion
Recuperacion
Comunicacion
Postmortem
Mejora
```

Incidentes prioritarios:

- Exposicion de datos personales.
- Acceso cross-tenant.
- Token Meta comprometido.
- Reenvio de documento incorrecto.
- IA revela informacion sensible.
- Campana enviada a audiencia incorrecta.
- Actor interno consulta datos masivos.

### 21. Checklist De Seguridad Para Release

- MFA habilitado para roles criticos.
- RBAC validado en backend.
- Tenant isolation probado.
- Firma webhook Meta validada.
- Cifrado en reposo y transito activo.
- Secretos fuera del repositorio.
- Logs sin PII sensible.
- Auditoria activa.
- Rate limits configurados.
- PDFs en bucket privado.
- URLs firmadas expiran.
- Guardrails IA activos.
- Pruebas OWASP basicas ejecutadas.
- Pruebas de permisos completadas.
- Plan de incidente documentado.

### 22. Criterios De Aceptacion

- Ningun usuario puede acceder a datos de otro tenant.
- Ningun agente sin permiso puede consultar saldo, apuestas, pagos o premios.
- Ningun cliente recibe comprobante, factura, saldo o premio sin validacion requerida.
- Todo reenvio de comprobante/factura queda auditado.
- Todo webhook de Meta sin firma valida se rechaza.
- Los documentos PDF se entregan mediante mecanismos seguros.
- Los logs no contienen tokens ni documentos completos.
- MFA es obligatorio para administradores y usuarios sensibles.
- IA escala o bloquea acciones prohibidas.
- Las credenciales de integraciones estan cifradas y rotables.
- Existe evidencia de pruebas de seguridad antes de produccion.
