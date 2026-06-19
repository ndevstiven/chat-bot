# Documento de Requisitos

## Plataforma web de atencion al cliente con IA para empresas de juegos de suerte y azar

### 1. Objetivo Del Sistema

El sistema tiene como objetivo centralizar, automatizar y controlar la atencion al cliente de empresas de juegos de suerte y azar mediante una plataforma web SaaS integrada con WhatsApp Business API, agentes humanos, flujos de inteligencia artificial y sistemas internos de negocio.

La plataforma debe permitir que los clientes finales contacten a la empresa por WhatsApp para resolver solicitudes relacionadas con comprobantes, facturas, saldos, apuestas, premios, pagos, recuperacion de acceso y atencion humana, garantizando trazabilidad, seguridad, cumplimiento, auditoria y eficiencia operativa.

### 2. Alcance

El sistema cubre:

- Recepcion y envio de mensajes por WhatsApp Business API.
- Atencion automatizada mediante IA.
- Escalamiento a agentes humanos.
- Gestion de conversaciones y tickets.
- Consulta de informacion transaccional en sistemas internos.
- Gestion de contactos y perfiles de clientes.
- Gestion de plantillas y campanas WhatsApp.
- Reportes operativos y de atencion.
- Administracion de usuarios, roles y permisos.
- Auditoria de acciones y consultas sensibles.
- Configuracion multiempresa bajo modelo SaaS.

El sistema no debe ejecutar pagos, modificar datos sensibles del jugador ni aprobar reclamos monetarios de forma autonoma sin reglas explicitas, autorizacion o intervencion humana.

### 3. Actores

#### 3.1 Cliente Final

Usuario que escribe por WhatsApp para solicitar soporte, consultar informacion o reclamar un caso.

#### 3.2 Agente De Atencion

Usuario interno que atiende conversaciones escaladas, responde mensajes, gestiona tickets y consulta informacion autorizada.

#### 3.3 Supervisor

Usuario responsable de monitorear agentes, reasignar casos, revisar SLA, controlar calidad y validar casos sensibles.

#### 3.4 Administrador De Empresa

Usuario responsable de configurar usuarios, roles, integraciones, plantillas, horarios, categorias y reglas operativas de su empresa.

#### 3.5 Superadministrador SaaS

Usuario operador de la plataforma que administra tenants, planes, limites, estado de clientes, configuracion global y soporte tecnico.

#### 3.6 Motor De IA

Componente automatico que clasifica intenciones, genera respuestas, ejecuta flujos seguros, solicita datos faltantes y escala a humanos cuando corresponde.

#### 3.7 Sistema Interno De Apuestas

Sistema externo que expone informacion de saldos, apuestas, resultados, premios, pagos y datos de usuario.

#### 3.8 Sistema De Facturacion

Sistema externo encargado de emitir, consultar o reenviar facturas.

#### 3.9 Meta WhatsApp Business API

Proveedor externo encargado de recibir, entregar y reportar eventos de mensajes WhatsApp.

### 4. Modulos Del Sistema

#### 4.1 Autenticacion Y Seguridad

Gestiona inicio de sesion, sesiones, MFA, recuperacion de acceso, permisos, tokens y proteccion de endpoints.

#### 4.2 Multiempresa / Tenant

Permite administrar multiples empresas dentro de la misma plataforma, aislando datos, configuracion, usuarios e integraciones.

#### 4.3 WhatsApp Business

Gestiona cuentas WhatsApp, webhooks, envio de mensajes, estados de entrega, plantillas, adjuntos y ventana de conversacion.

#### 4.4 Inbox De Conversaciones

Permite a agentes atender conversaciones, ver historial, responder, asignar, transferir, cerrar y etiquetar casos.

#### 4.5 IA Conversacional

Clasifica intenciones, ejecuta flujos, consulta bases de conocimiento, propone respuestas y decide escalamiento segun reglas.

#### 4.6 Tickets

Gestiona casos formales derivados de conversaciones, reclamos, solicitudes no resueltas o procesos que requieren seguimiento.

#### 4.7 Contactos Y Clientes

Administra informacion del cliente, telefono, identificacion, estado de validacion, historial y segmentacion.

#### 4.8 Apuestas

Consulta apuestas recientes, estado, valor, fecha, canal y resultado desde sistemas internos.

#### 4.9 Comprobantes Y Facturacion

Permite consultar, validar y reenviar comprobantes o facturas al cliente por canales autorizados.

#### 4.10 Pagos Y Premios

Permite consultar pagos, premios pendientes, estados, reclamos y evidencias.

#### 4.11 Campanas Y Plantillas

Gestiona campanas de WhatsApp, segmentos, plantillas aprobadas, programacion, envios y metricas.

#### 4.12 Reportes

Genera indicadores de atencion, automatizacion, agentes, SLA, tickets, campanas y consultas operativas.

#### 4.13 Integraciones

Configura credenciales, endpoints, parametros, disponibilidad y logs de sistemas externos.

#### 4.14 Auditoria

Registra acciones de usuarios, IA, sistema, consultas sensibles, cambios de configuracion y eventos relevantes.

### 5. Casos De Uso

#### CU-001 Recibir Mensaje De WhatsApp

Actor principal: Cliente final.

Descripcion: El cliente envia un mensaje por WhatsApp y el sistema lo recibe mediante webhook.

Flujo basico:

1. Cliente envia mensaje.
2. Meta entrega evento al webhook.
3. Sistema valida origen y estructura del evento.
4. Sistema identifica tenant y contacto.
5. Sistema crea o actualiza conversacion.
6. Sistema registra mensaje entrante.
7. Sistema invoca clasificacion de IA.

Criterio de exito: el mensaje queda asociado a una conversacion y disponible para IA o agente.

#### CU-002 Resolver Solicitud Por IA

Actor principal: Motor de IA.

Descripcion: La IA clasifica la solicitud y responde automaticamente cuando el caso es seguro y soportado.

Flujo basico:

1. IA identifica intencion.
2. Sistema valida si requiere identidad.
3. Sistema solicita datos faltantes si aplica.
4. Sistema consulta sistema interno autorizado.
5. IA genera respuesta.
6. Sistema envia respuesta por WhatsApp.
7. Sistema audita la accion.

Criterio de exito: el cliente recibe respuesta correcta sin intervencion humana.

#### CU-003 Escalar A Agente Humano

Actor principal: Cliente final o IA.

Descripcion: La conversacion es transferida a un asesor cuando el cliente lo solicita o la IA no puede resolver.

Flujo basico:

1. Cliente solicita asesor o IA detecta necesidad de escalamiento.
2. Sistema cambia estado a espera de agente.
3. Sistema asigna agente disponible o cola.
4. Agente visualiza conversacion.
5. Cliente recibe mensaje de espera.

Criterio de exito: la conversacion queda asignada o en cola visible para atencion.

#### CU-004 Consultar Saldo

Actor principal: Cliente final.

Descripcion: El cliente solicita saldo disponible.

Flujo basico:

1. Cliente solicita saldo.
2. IA identifica intencion `balance_query`.
3. Sistema valida identidad reforzada.
4. Sistema consulta core de usuarios o apuestas.
5. Sistema responde saldo si el usuario esta autorizado.
6. Sistema audita consulta sensible.

Criterio de exito: el saldo se informa solo al cliente validado.

#### CU-005 Reenviar Comprobante

Actor principal: Cliente final.

Descripcion: El cliente indica que no recibio comprobante.

Flujo basico:

1. Cliente solicita comprobante.
2. IA identifica intencion.
3. Sistema valida identidad.
4. Sistema consulta comprobantes recientes.
5. Sistema reenvia comprobante si existe.
6. Si no existe, crea ticket.

Criterio de exito: el comprobante se reenvia o se crea un caso formal.

#### CU-006 Consultar Factura

Actor principal: Cliente final.

Descripcion: El cliente solicita una factura no recibida.

Flujo basico:

1. Cliente solicita factura.
2. Sistema valida identidad.
3. Sistema consulta facturador.
4. Sistema reenvia factura o crea ticket.
5. Sistema audita consulta.

Criterio de exito: el cliente recibe factura o numero de caso.

#### CU-007 Consultar Apuestas Recientes

Actor principal: Cliente final.

Descripcion: El cliente consulta sus apuestas recientes.

Flujo basico:

1. Cliente solicita apuestas.
2. Sistema valida identidad reforzada.
3. Sistema consulta core de apuestas.
4. Sistema responde resumen permitido.
5. Sistema audita consulta.

Criterio de exito: se muestran solo apuestas del cliente validado.

#### CU-008 Consultar Premios Pendientes

Actor principal: Cliente final.

Descripcion: El cliente consulta si tiene premios pendientes.

Flujo basico:

1. Cliente solicita premios.
2. Sistema valida identidad.
3. Sistema consulta premios.
4. Sistema responde estado y pasos siguientes.
5. Si hay inconsistencia, crea ticket.

Criterio de exito: el cliente recibe informacion de premios o se genera caso.

#### CU-009 Reclamar Pago

Actor principal: Cliente final.

Descripcion: El cliente reporta un pago no recibido o inconsistente.

Flujo basico:

1. Cliente reporta problema de pago.
2. IA clasifica intencion `payment_claim`.
3. Sistema valida identidad.
4. Sistema crea ticket de prioridad alta.
5. Sistema asigna o escala a agente autorizado.
6. Sistema audita caso.

Criterio de exito: se crea ticket con prioridad adecuada y trazabilidad.

#### CU-010 Gestionar Campana WhatsApp

Actor principal: Administrador de empresa.

Descripcion: El administrador crea y programa una campana usando plantillas aprobadas.

Flujo basico:

1. Usuario selecciona plantilla aprobada.
2. Define segmento de contactos.
3. Configura fecha de envio.
4. Sistema valida opt-in y limites.
5. Sistema programa campana.
6. Sistema reporta resultados.

Criterio de exito: la campana se envia solo a contactos habilitados.

### 6. Reglas De Negocio

RN-001. Toda informacion debe estar asociada a un tenant.

RN-002. Un usuario no puede acceder a informacion de otro tenant.

RN-003. Las consultas de saldo, apuestas, premios, pagos, comprobantes y facturas requieren validacion de identidad.

RN-004. Los reclamos de pago deben crear ticket de prioridad alta.

RN-005. La IA debe escalar a humano cuando la confianza sea inferior al umbral configurado.

RN-006. La IA debe escalar a humano cuando el cliente solicite asesor.

RN-007. La IA no puede aprobar pagos, modificar datos personales, cerrar reclamos monetarios ni cambiar credenciales por si sola.

RN-008. Todo acceso a datos sensibles debe quedar auditado.

RN-009. Solo se pueden enviar campanas WhatsApp a contactos con opt-in valido.

RN-010. Solo se pueden usar plantillas aprobadas por Meta para mensajes iniciados por la empresa fuera de la ventana permitida.

RN-011. Una conversacion cerrada no debe recibir mensajes de agente sin reabrirse.

RN-012. Los tickets deben tener categoria, prioridad, estado y trazabilidad de cambios.

RN-013. Las credenciales de integraciones deben almacenarse cifradas.

RN-014. Los mensajes duplicados del proveedor no deben duplicar tickets ni conversaciones.

RN-015. Las acciones administrativas deben registrarse en auditoria.

### 7. Requisitos Funcionales

#### RF-001 Autenticacion

El sistema debe permitir iniciar sesion con usuario y contrasena.

#### RF-002 MFA

El sistema debe permitir habilitar segundo factor para usuarios administrativos.

#### RF-003 Gestion De Usuarios

El sistema debe permitir crear, editar, desactivar y listar usuarios por tenant.

#### RF-004 Roles Y Permisos

El sistema debe permitir asignar roles y permisos a usuarios.

#### RF-005 Recepcion De Webhooks WhatsApp

El sistema debe recibir eventos de mensajes, estados y errores desde Meta WhatsApp Business API.

#### RF-006 Validacion De Webhooks

El sistema debe validar que los webhooks provienen de Meta.

#### RF-007 Envio De Mensajes

El sistema debe enviar mensajes de texto, plantillas y adjuntos por WhatsApp.

#### RF-008 Gestion De Conversaciones

El sistema debe crear, listar, filtrar, asignar, transferir, cerrar y reabrir conversaciones.

#### RF-009 Inbox De Agente

El sistema debe ofrecer una interfaz para que agentes respondan conversaciones y consulten contexto del cliente.

#### RF-010 Clasificacion De Intencion

El sistema debe clasificar mensajes entrantes en intenciones configuradas.

#### RF-011 Respuestas Automaticas

El sistema debe responder automaticamente cuando la intencion, confianza y reglas de negocio lo permitan.

#### RF-012 Escalamiento A Humano

El sistema debe escalar conversaciones a agentes cuando aplique.

#### RF-013 Gestion De Tickets

El sistema debe crear, actualizar, asignar, cerrar y consultar tickets.

#### RF-014 SLA

El sistema debe calcular vencimientos de SLA por categoria, prioridad y horario de atencion.

#### RF-015 Gestion De Contactos

El sistema debe crear, actualizar y consultar contactos.

#### RF-016 Historial Del Cliente

El sistema debe mostrar conversaciones, tickets y eventos asociados al cliente.

#### RF-017 Consulta De Saldo

El sistema debe consultar saldo en sistema interno autorizado.

#### RF-018 Consulta De Apuestas

El sistema debe consultar apuestas recientes del cliente validado.

#### RF-019 Consulta De Premios

El sistema debe consultar premios pendientes del cliente validado.

#### RF-020 Consulta De Pagos

El sistema debe consultar estado de pagos y reclamos.

#### RF-021 Consulta De Comprobantes

El sistema debe consultar y reenviar comprobantes.

#### RF-022 Consulta De Facturas

El sistema debe consultar y reenviar facturas.

#### RF-023 Campanas WhatsApp

El sistema debe crear, programar, ejecutar y medir campanas WhatsApp.

#### RF-024 Plantillas

El sistema debe gestionar plantillas, variables, idioma, estado y aprobacion.

#### RF-025 Flujos IA

El sistema debe permitir configurar flujos por intencion.

#### RF-026 Base De Conocimiento

El sistema debe permitir cargar documentos para respuestas asistidas por IA.

#### RF-027 Reportes Operativos

El sistema debe mostrar metricas de conversaciones, tickets, agentes, campanas e IA.

#### RF-028 Auditoria

El sistema debe registrar acciones relevantes con actor, fecha, entidad y metadatos.

#### RF-029 Integraciones

El sistema debe configurar endpoints, credenciales y parametros de sistemas externos.

#### RF-030 Manejo De Errores Externos

El sistema debe crear eventos de error cuando una integracion falle y permitir reintentos.

### 8. Requisitos No Funcionales

#### RNF-001 Disponibilidad

El sistema debe tener disponibilidad objetivo minima de 99.5% mensual para el MVP productivo.

#### RNF-002 Rendimiento

El sistema debe procesar webhooks entrantes en menos de 2 segundos para confirmacion al proveedor.

#### RNF-003 Escalabilidad

El sistema debe escalar horizontalmente workers de mensajeria, IA y campanas.

#### RNF-004 Seguridad

El sistema debe aplicar cifrado en transito, control de acceso, validacion de origen y proteccion contra abuso.

#### RNF-005 Privacidad

El sistema debe proteger datos personales y transaccionales mediante minimo privilegio, enmascaramiento y auditoria.

#### RNF-006 Observabilidad

El sistema debe exponer logs, metricas y trazas para APIs, workers, webhooks e integraciones.

#### RNF-007 Trazabilidad

Toda accion sensible debe poder reconstruirse desde logs de auditoria.

#### RNF-008 Mantenibilidad

El sistema debe separar dominio, infraestructura, integraciones y presentacion.

#### RNF-009 Testeabilidad

El sistema debe permitir pruebas unitarias, integracion, contrato y E2E.

#### RNF-010 Resiliencia

El sistema debe tolerar fallos temporales de sistemas externos mediante colas, reintentos y circuit breakers.

#### RNF-011 Usabilidad

La interfaz debe permitir que un agente atienda conversaciones con bajo cambio de contexto.

#### RNF-012 Accesibilidad

La interfaz web debe cumplir al menos WCAG 2.1 AA en componentes principales.

#### RNF-013 Compatibilidad

La aplicacion web debe funcionar en versiones modernas de Chrome, Edge y Firefox.

#### RNF-014 Auditabilidad

Los registros de auditoria no deben ser modificables por usuarios operativos.

#### RNF-015 Latencia De Respuesta IA

Las respuestas automaticas deben generarse preferiblemente en menos de 5 segundos, salvo dependencia externa.

### 9. Restricciones

- La comunicacion inicial debe soportar WhatsApp Business API oficial de Meta.
- El envio proactivo fuera de ventana debe usar plantillas aprobadas.
- La plataforma debe operar bajo modelo multi-tenant.
- Los datos sensibles deben estar segregados por empresa.
- La IA debe estar limitada por reglas de negocio y permisos.
- Las integraciones con sistemas internos pueden tener disponibilidad, formatos y tiempos de respuesta variables.
- El sistema debe respetar politicas de tratamiento de datos personales aplicables al pais de operacion.
- La plataforma debe permitir auditoria para sectores regulados.

### 10. Dependencias

- Meta WhatsApp Business API.
- Proveedor de IA.
- Sistema interno de apuestas.
- Sistema interno de usuarios o identidad del jugador.
- Sistema de facturacion.
- Sistema de pagos.
- Sistema de premios.
- Infraestructura de base de datos.
- Servicio de almacenamiento de adjuntos.
- Servicio de colas o procesamiento asincrono.
- Proveedor de correo o SMS si se requiere notificacion adicional.

### 11. Riesgos

#### R-001 Cambios En Politicas De Meta

Impacto: alto.

Mitigacion: mantener capa de abstraccion para mensajeria y monitorear cambios de API.

#### R-002 Respuestas Incorrectas De IA

Impacto: alto.

Mitigacion: guardrails, umbrales de confianza, revision humana y auditoria.

#### R-003 Acceso Indebido A Datos Sensibles

Impacto: alto.

Mitigacion: RBAC, tenant isolation, enmascaramiento, auditoria y pruebas de seguridad.

#### R-004 Fallas En Sistemas Internos

Impacto: medio-alto.

Mitigacion: colas, reintentos, degradacion controlada y tickets automaticos.

#### R-005 Duplicidad De Mensajes

Impacto: medio.

Mitigacion: idempotencia por `provider_message_id`.

#### R-006 Campanas No Conformes

Impacto: alto.

Mitigacion: opt-in obligatorio, plantillas aprobadas y limites por tenant.

#### R-007 Bajo Rendimiento En Horas Pico

Impacto: medio-alto.

Mitigacion: procesamiento asincrono, escalamiento horizontal y pruebas de carga.

#### R-008 Incumplimiento Regulatorio

Impacto: alto.

Mitigacion: revision legal, politicas de retencion, auditoria y controles de acceso.

### 12. Criterios De Aceptacion Generales

CA-001. Dado un mensaje entrante de WhatsApp, cuando el webhook lo recibe, entonces el sistema debe crear o actualizar contacto, conversacion y mensaje.

CA-002. Dado un mensaje con intencion conocida, cuando la IA lo clasifica con confianza suficiente, entonces el sistema debe ejecutar el flujo correspondiente.

CA-003. Dado un mensaje de "hablar con asesor", cuando se procese, entonces la conversacion debe quedar en estado de espera o asignada a un agente.

CA-004. Dado un cliente que solicita saldo, cuando no haya validacion de identidad, entonces el sistema no debe revelar informacion sensible.

CA-005. Dado un reclamo de pago, cuando se procese, entonces debe crearse un ticket de prioridad alta.

CA-006. Dado un usuario de un tenant, cuando consulte informacion, entonces no debe poder acceder a datos de otro tenant.

CA-007. Dado un agente sin permiso, cuando intente consultar datos sensibles, entonces el sistema debe rechazar la operacion.

CA-008. Dado un mensaje duplicado del proveedor, cuando se procese, entonces no debe duplicar conversacion, mensaje ni ticket.

CA-009. Dado un envio de campana, cuando el contacto no tenga opt-in, entonces el sistema no debe enviar el mensaje.

CA-010. Dado un evento sensible, cuando ocurra, entonces debe quedar registro en auditoria.

CA-011. Dado que un sistema externo falle, cuando el usuario realice una consulta, entonces el sistema debe informar indisponibilidad controlada y crear evento o ticket si aplica.

CA-012. Dado un supervisor, cuando ingrese al dashboard, entonces debe ver conversaciones abiertas, tickets, SLA y metricas de atencion.

CA-013. Dado un administrador, cuando configure una integracion, entonces las credenciales deben quedar protegidas y no visibles en texto plano.

CA-014. Dado un agente, cuando atienda una conversacion, entonces debe ver historial, contacto, tickets y acciones permitidas segun su rol.

CA-015. Dado un cierre de ticket, cuando se complete, entonces debe registrarse resolucion, usuario, fecha y trazabilidad.
