# Plan De Pruebas

## Plataforma SaaS de atencion al cliente con IA integrada a WhatsApp Business API

### 1. Objetivo

Definir la estrategia integral de pruebas para validar funcionalidad, integraciones, APIs, seguridad, rendimiento, regresion y flujos end-to-end de la plataforma SaaS de atencion al cliente con IA, WhatsApp Business API, agentes humanos e integraciones con sistemas internos de apuestas, comprobantes, facturacion, pagos y premios.

### 2. Alcance

Incluye pruebas sobre:

- Frontend web SaaS.
- Backend API.
- Webhooks Meta WhatsApp Business API.
- Motor de IA conversacional.
- Integraciones internas del cliente.
- Colas de mensajes.
- Base de datos.
- Seguridad, roles y permisos.
- Auditoria.
- Reportes.
- Campanas.
- Flujos criticos de atencion.

Fuera de alcance inicial:

- Pruebas de dispositivos moviles nativos si no existe app movil.
- Certificacion formal regulatoria, aunque se preparan evidencias.
- Pruebas de proveedores externos fuera de ambientes sandbox o mocks controlados.

### 3. Estrategia General

```txt
Unit tests
  Validan reglas de dominio, clasificadores, servicios y validadores.

Integration tests
  Validan comunicacion entre backend, DB, Redis, colas y adaptadores.

API tests
  Validan contratos REST, errores, permisos e idempotencia.

E2E tests
  Validan flujos completos desde WhatsApp/web hasta resolucion.

Security tests
  Validan autenticacion, autorizacion, tenant isolation y datos sensibles.

Load tests
  Validan webhooks, envio de mensajes, campanas y consultas concurrentes.

Regression tests
  Validan que cambios nuevos no rompan flujos criticos.
```

### 4. Ambientes De Prueba

#### 4.1 Local

Uso:

- Desarrollo.
- Unit tests.
- Component tests.
- Pruebas con mocks.

#### 4.2 QA / Development

Uso:

- Integracion continua.
- APIs con DB real.
- Redis y colas.
- Mocks de Meta y APIs internas.

#### 4.3 Staging

Uso:

- Pruebas E2E.
- Pruebas de carga controladas.
- Sandbox Meta.
- APIs internas sandbox.
- Validacion preproduccion.

#### 4.4 Produccion

Uso:

- Smoke tests no destructivos.
- Monitoreo.
- Validacion de despliegue.

### 5. Datos De Prueba

Crear dataset controlado:

```txt
Tenant A
  Admin
  Supervisor
  Agente
  Auditor
  Cliente validado
  Cliente no validado
  Cliente con apuestas recientes
  Cliente sin apuestas
  Cliente con premios pendientes
  Cliente con pago pendiente
  Cliente bloqueado

Tenant B
  Datos similares para validar aislamiento multi-tenant
```

Datos transaccionales:

```txt
Apuesta con comprobante PDF.
Apuesta sin comprobante.
Factura emitida.
Factura pendiente.
Premio pendiente.
Premio pagado.
Pago pendiente.
Pago fallido.
Ticket abierto.
Campana programada.
Plantilla aprobada.
Plantilla rechazada.
```

### 6. Pruebas Funcionales

#### 6.1 Autenticacion

Casos:

- Login exitoso.
- Login con password incorrecta.
- Login de usuario desactivado.
- Refresh token valido.
- Refresh token vencido.
- Logout invalida sesion.
- MFA requerido para administrador.
- Bloqueo por intentos fallidos.

Criterio:

- Solo usuarios validos acceden.
- Sesiones y tokens se comportan segun politica.

#### 6.2 Roles Y Permisos

Casos:

- Agente ve solo conversaciones asignadas o permitidas.
- Supervisor reasigna conversaciones.
- Auditor consulta auditoria pero no responde mensajes.
- Usuario sin permiso no consulta saldo.
- Usuario sin permiso no lanza campanas.
- Tenant admin no accede a otros tenants.

Criterio:

- Cada endpoint y pantalla respeta permisos.

#### 6.3 Conversaciones

Casos:

- Crear conversacion desde mensaje entrante.
- Asignar conversacion.
- Transferir conversacion.
- Enviar respuesta.
- Agregar nota interna.
- Cerrar conversacion.
- Reabrir conversacion.
- Ver historial de mensajes.

Criterio:

- Estados y eventos se actualizan correctamente.

#### 6.4 Motor IA

Casos:

- Clasifica intencion conocida.
- Pide aclaracion en intencion ambigua.
- Escala si confianza baja.
- Escala si cliente pide asesor.
- No revela datos sensibles sin identidad.
- Genera sugerencia para agente.
- Registra decision IA.

Criterio:

- IA actua dentro de reglas y guardrails.

#### 6.5 Tickets

Casos:

- Crear ticket manual.
- Crear ticket automatico desde IA.
- Asignar ticket.
- Cambiar prioridad.
- Agregar comentario.
- Adjuntar evidencia.
- Resolver.
- Cerrar.
- SLA vencido.

Criterio:

- Ticket mantiene timeline, estado y auditoria.

### 7. Pruebas De Integracion

#### 7.1 Meta WhatsApp Business API

Casos:

- Verificacion GET del webhook.
- POST webhook con firma valida.
- POST webhook con firma invalida.
- Mensaje de texto entrante.
- Mensaje interactivo entrante.
- Estado `sent`.
- Estado `delivered`.
- Estado `read`.
- Estado `failed`.
- Evento duplicado.

Criterio:

- Eventos validos se procesan una sola vez.
- Eventos invalidos se rechazan.

#### 7.2 APIs Internas Del Cliente

Casos:

- Autenticacion client credentials.
- Consulta usuario.
- Envio OTP.
- Verificacion OTP.
- Consulta saldo.
- Consulta apuestas.
- Consulta comprobantes.
- Reenvio comprobante.
- Consulta facturas.
- Reenvio factura.
- Consulta premios.
- Consulta pagos.
- Creacion ticket externo.

Criterio:

- Adaptadores normalizan respuestas y errores.

#### 7.3 Redis Y Colas

Casos:

- Encolar mensaje inbound.
- Procesar mensaje outbound.
- Reintentar fallo transitorio.
- Enviar a dead-letter tras maximos intentos.
- Idempotencia por job ID.
- Campana masiva encolada.

Criterio:

- No se pierden eventos ni se duplican acciones criticas.

### 8. Pruebas De API

Validar para cada endpoint:

- Autenticacion requerida.
- Permisos requeridos.
- Validacion de DTO.
- Respuesta exitosa.
- Respuesta de error canonica.
- Paginacion.
- Filtros.
- Idempotencia.
- Tenant isolation.
- Auditoria si aplica.

Endpoints criticos:

```txt
POST /auth/login
GET /auth/me
POST /webhooks/meta/whatsapp
GET /conversations
POST /conversations/:id/messages
POST /conversations/:id/assign
GET /contacts/:id/history
POST /contacts/:id/verify-identity
GET /customers/:id/balance
GET /customers/:id/bets
GET /customers/:id/receipts
POST /customers/:id/receipts/:receiptId/resend
GET /customers/:id/invoices
POST /customers/:id/invoices/:invoiceId/resend
GET /customers/:id/prizes
GET /customers/:id/payments
POST /tickets
POST /campaigns
GET /audit-logs
```

### 9. Pruebas De Seguridad

#### 9.1 Autenticacion

- JWT ausente.
- JWT invalido.
- JWT vencido.
- Refresh token reutilizado.
- Token de otro tenant.
- Fuerza bruta login.

#### 9.2 Autorizacion

- Acceso sin permiso.
- Acceso con rol incorrecto.
- Escalamiento horizontal entre tenants.
- Acceso directo por ID a entidad de otro tenant.

#### 9.3 Datos Sensibles

- Documento completo no visible.
- Saldo no visible sin permiso.
- Apuestas no visibles sin identidad.
- Premios no visibles sin identidad.
- Pagos no visibles sin identidad.
- Logs no contienen secretos.
- URLs firmadas expiran.

#### 9.4 Webhooks

- Firma invalida rechazada.
- Replay attack detectado.
- Payload demasiado grande rechazado.
- Payload malformado no rompe servicio.

#### 9.5 OWASP

- XSS en mensajes.
- SQL injection en filtros.
- CSRF si aplica.
- Broken access control.
- Sensitive data exposure.
- Rate limiting.

### 10. Pruebas De Carga

#### 10.1 Escenarios

Webhook inbound:

```txt
100 msg/min
500 msg/min
1000 msg/min
```

Inbox:

```txt
100 agentes concurrentes
500 agentes concurrentes
```

Campanas:

```txt
10.000 destinatarios
100.000 destinatarios
```

IA:

```txt
100 clasificaciones/min
500 clasificaciones/min
```

Reportes:

```txt
50 usuarios generando reportes simultaneos
```

#### 10.2 Metricas

- Latencia p50/p95/p99.
- Throughput.
- Errores 4xx/5xx.
- Profundidad de colas.
- Tiempo de procesamiento de job.
- Uso CPU/memoria.
- Conexiones DB.
- Tasa de timeouts.

#### 10.3 Criterios

- Webhook responde en menos de 2 segundos p95.
- API principal responde en menos de 500 ms p95 para consultas simples.
- No hay perdida de mensajes.
- Colas se drenan tras pico.
- Campanas respetan rate limit.

### 11. Pruebas De Regresion

Suite minima en cada release:

- Login.
- Recibir WhatsApp.
- Clasificar intencion.
- Crear conversacion.
- Responder mensaje.
- Crear ticket.
- Reenviar comprobante.
- Reenviar factura.
- Consultar premios.
- Lanzar campana sandbox.
- Ver auditoria.
- Validar permisos.
- Smoke dashboard.

Criterio:

- Cero fallos en flujos P0/P1 antes de release.

### 12. Pruebas E2E

#### E2E-001 No Me Llego El Comprobante

Flujo:

1. Cliente escribe por WhatsApp.
2. Webhook recibe mensaje.
3. IA clasifica `resend_receipt`.
4. IA solicita identidad.
5. Cliente envia documento.
6. Sistema valida identidad.
7. Sistema consulta apuestas.
8. Cliente selecciona apuesta.
9. Sistema obtiene comprobante.
10. Sistema envia PDF por WhatsApp.
11. Cliente confirma recepcion.
12. Sistema cierra caso.
13. Auditoria registra todo.

Resultado esperado:

- Comprobante enviado.
- Caso resuelto.
- Auditoria completa.

#### E2E-002 Factura No Recibida

Flujo similar:

- Intencion `resend_invoice`.
- Validacion identidad.
- Consulta facturacion.
- Envio PDF.
- Confirmacion.
- Cierre.

#### E2E-003 Premio Pendiente

Flujo:

- Cliente consulta premios.
- Identidad fuerte.
- Consulta premios.
- IA informa estado.
- Si requiere gestion, crea ticket.

#### E2E-004 Campana WhatsApp

Flujo:

- Admin crea audiencia.
- Selecciona plantilla aprobada.
- Programa campana.
- Worker envia mensajes.
- Meta retorna estados.
- Dashboard muestra metricas.

### 13. Casos De Prueba: Reenviar Comprobante

| ID | Caso | Precondicion | Resultado esperado |
|---|---|---|---|
| RC-001 | Intencion detectada | Mensaje "no me llego el comprobante" | IA clasifica `resend_receipt` |
| RC-002 | Identidad requerida | Cliente no validado | IA solicita documento |
| RC-003 | Identidad valida | Documento coincide | Continua flujo |
| RC-004 | Identidad invalida | Documento no coincide | Escala a humano |
| RC-005 | Apuestas encontradas | Cliente tiene apuestas | Lista opciones |
| RC-006 | Sin apuestas | Cliente sin apuestas | Crea ticket |
| RC-007 | Seleccion valida | Cliente responde "1" | Obtiene comprobante |
| RC-008 | Seleccion invalida | Cliente responde "9" | Solicita opcion valida |
| RC-009 | Comprobante existe | Receipt disponible | Envia PDF WhatsApp |
| RC-010 | Comprobante no existe | Receipt faltante | Crea ticket |
| RC-011 | Envio PDF falla | Meta retorna error | Reintenta o escala |
| RC-012 | Reenvio email aceptado | Correo registrado | Envia email |
| RC-013 | Confirmacion recibida | Cliente responde si | Cierra caso |
| RC-014 | No confirma | Timeout | Deja pendiente o escala |
| RC-015 | Evento duplicado | Mismo wamid | No duplica reenvio |

### 14. Casos De Prueba: Facturas

| ID | Caso | Precondicion | Resultado esperado |
|---|---|---|---|
| FAC-001 | Intencion factura | "no me llego la factura" | Clasifica `resend_invoice` |
| FAC-002 | Identidad faltante | Cliente no validado | Solicita documento |
| FAC-003 | Factura emitida | Factura disponible | Envia PDF |
| FAC-004 | Factura pendiente | Factura no emitida | Crea ticket |
| FAC-005 | Facturador caido | API 503 | Crea evento integracion |
| FAC-006 | Reenvio email | Correo registrado | Email enviado |
| FAC-007 | Plantilla requerida | Fuera de ventana WhatsApp | Usa plantilla aprobada |
| FAC-008 | Auditoria | Reenvio exitoso | Evento auditado |

### 15. Casos De Prueba: Premios

| ID | Caso | Precondicion | Resultado esperado |
|---|---|---|---|
| PRZ-001 | Consulta premios | "tengo premios pendientes" | Clasifica `prizes_query` |
| PRZ-002 | Sin identidad fuerte | Cliente no validado | No revela datos |
| PRZ-003 | Premio pendiente | API retorna premio | Muestra monto/estado |
| PRZ-004 | Sin premios | API retorna vacio | Informa sin crear ticket |
| PRZ-005 | Premio vencido | Estado vencido | Escala o crea ticket |
| PRZ-006 | API caida | 503 | Mensaje controlado y ticket |
| PRZ-007 | Usuario bloqueado | API retorna bloqueado | Escala a asesor |
| PRZ-008 | Auditoria | Consulta exitosa | Registra consulta sensible |

### 16. Casos De Prueba: Campanas

| ID | Caso | Precondicion | Resultado esperado |
|---|---|---|---|
| CAM-001 | Crear campana | Usuario autorizado | Campana en borrador |
| CAM-002 | Plantilla aprobada | Template approved | Permite programar |
| CAM-003 | Plantilla rechazada | Template rejected | Bloquea programacion |
| CAM-004 | Audiencia sin opt-in | Contactos sin consentimiento | Excluye contactos |
| CAM-005 | Programar campana | Fecha valida | Estado scheduled |
| CAM-006 | Ejecutar campana | Worker activo | Mensajes encolados |
| CAM-007 | Rate limit | Volumen alto | Respeta limite |
| CAM-008 | Pausar campana | Running | Detiene nuevos envios |
| CAM-009 | Estados Meta | delivered/read/failed | Actualiza metricas |
| CAM-010 | Cancelar campana | Scheduled | Estado cancelled |
| CAM-011 | Auditoria | Lanzamiento | Evento auditado |

### 17. Criterios De Aceptacion Globales

- Todos los flujos P0 pasan en staging.
- Webhook Meta valida firma y responde rapido.
- No existe acceso cruzado entre tenants.
- La IA no revela datos sensibles sin identidad.
- Las consultas sensibles quedan auditadas.
- Las colas reintentan fallos transitorios.
- Los eventos duplicados no duplican acciones.
- Las campanas no envian a contactos sin opt-in.
- Las plantillas no aprobadas no se envian.
- Los errores externos generan mensajes controlados.
- Los reportes principales muestran datos coherentes.
- No hay vulnerabilidades criticas o altas abiertas.

### 18. Matriz De Riesgos

| Riesgo | Probabilidad | Impacto | Nivel | Mitigacion | Pruebas |
|---|---:|---:|---:|---|---|
| IA revela datos sensibles | Media | Alto | Alto | Guardrails, identidad fuerte, tests negativos | Seguridad, E2E |
| Acceso entre tenants | Baja | Alto | Alto | TenantGuard, indices, pruebas IDOR | Seguridad, API |
| Webhook duplicado crea doble caso | Alta | Medio | Alto | Idempotencia por wamid | Integracion, E2E |
| Firma Meta no validada | Baja | Alto | Alto | Signature guard obligatorio | Seguridad |
| API interna caida | Media | Medio | Medio | Retries, circuit breaker, tickets | Integracion, E2E |
| Campana enviada sin opt-in | Media | Alto | Alto | Validacion audiencia, bloqueo | Funcional, E2E |
| Plantilla rechazada enviada | Media | Medio | Medio | Validar estado approved | Funcional |
| Perdida de mensajes en cola | Baja | Alto | Alto | DLQ, monitoreo, ack correcto | Carga, integracion |
| PDF incorrecto enviado | Baja | Alto | Alto | Validar ownership receipt/customer | Funcional, seguridad |
| Reportes inconsistentes | Media | Medio | Medio | Agregaciones verificadas | Regresion |
| Latencia alta en webhook | Media | Alto | Alto | Procesamiento asincrono | Carga |
| Logs contienen PII/secrets | Media | Alto | Alto | Redaccion y pruebas de logs | Seguridad |
| Reintentos generan spam | Media | Medio | Medio | Retry policy e idempotencia | Integracion |
| Error de permisos en agente | Media | Medio | Medio | RBAC backend | API, seguridad |

### 19. Evidencias Requeridas

- Reporte de ejecucion automatizada.
- Capturas E2E de flujos criticos.
- Logs con correlation ID.
- Evidencia de auditoria.
- Resultados de carga.
- Reporte de seguridad.
- Matriz de defectos.
- Aprobacion PO/QA para release.

### 20. Definicion De Listo Para Produccion

- Smoke tests productivos definidos.
- Monitoreo y alertas activos.
- Rollback documentado.
- DLQ monitoreada.
- Dashboards de errores disponibles.
- Backups validados.
- Pruebas P0/P1 exitosas.
- Riesgos altos mitigados o aceptados formalmente.
