# Plan de Historias de Usuario - Apostala / Bheex

## Contexto

Este plan reparte el trabajo entre 3 personas para llevar Avyro/Bheex a una app funcional para Apostala Paraguay. Se cruza el estado actual del monorepo con los nuevos flujos conversacionales del documento `Flujos_Conversacionales_Bheex_Apostala.docx`.

## Objetivo de producto

Construir una plataforma operativa de soporte con IA para Apostala que permita:

- Atender web chat, Instagram Direct y WhatsApp por BSP autorizado.
- Enrutar mensajes con IA en espanol paraguayo.
- Resolver automaticamente consultas frecuentes de Megaloto y Quiniela.
- Escalar a Zendesk cuando haya riesgo, bloqueo, pago vencido, anulacion o solicitud humana.
- Administrar usuarios, permisos, tenants, roles, flujos, tickets, conversaciones y auditoria.
- Redisenar el panel para que sea usable como centro operativo real.

## Reparto por persona

| Persona | Frente | Resultado esperado |
|---|---|---|
| Persona 1 | Plataforma, tenants, usuarios, roles, permisos, auth y auditoria | Backend seguro y administrable por tenant |
| Persona 2 | Flujos IA, Zendesk, integraciones Apostala y automatizacion | Flujos 0-6 funcionando con escalamiento y trazabilidad |
| Persona 3 | Redisenio visual, frontend operativo, formularios y validaciones QA/UAT | Dashboard funcional, visualmente consistente y validado end-to-end |

## Definicion de listo

Cada HU debe cumplir:

- Tiene migracion Prisma si modifica datos.
- Tiene endpoint o pantalla conectada a datos reales, no solo mock.
- Tiene validacion de tenant en backend.
- Tiene permisos aplicados en backend y frontend.
- Tiene estado de carga, error y vacio en UI.
- Tiene pruebas manuales documentadas o test automatizado cuando aplique.
- Registra auditoria cuando toca datos sensibles, roles, permisos, tickets o integraciones.

## Persona 1 - Plataforma, seguridad y administracion

### HU-P1-001 - CRUD de tenants

Como superadministrador SaaS, quiero crear, listar, editar, suspender y reactivar tenants para operar Apostala y futuros clientes desde la misma plataforma.

**Criterios de aceptacion**

- Existe modelo de tenant con estado `active`, `suspended`, `inactive`.
- Existe endpoint para crear tenant con nombre, timezone, pais, plan y estado.
- Existe endpoint para listar tenants con filtros por estado y busqueda por nombre.
- Existe endpoint para editar nombre, timezone, plan y estado.
- Suspender tenant bloquea accesos no superadmin.
- No se elimina fisicamente un tenant con datos asociados.

**Validaciones**

- No permite nombres vacios.
- No permite duplicar nombre activo.
- No permite suspender el tenant actual si es el unico tenant activo del superadmin.
- Todas las consultas quedan aisladas por tenant excepto rutas superadmin.

### HU-P1-002 - Contexto multi-tenant en JWT

Como usuario con acceso a uno o varios tenants, quiero que mi sesion incluya tenant activo para que la plataforma filtre correctamente datos y permisos.

**Criterios de aceptacion**

- Login devuelve `tenantId`, roles y permisos.
- Usuario multi-tenant puede cambiar tenant activo.
- Backend rechaza requests sin tenant cuando el endpoint lo requiere.
- Frontend actualiza datos al cambiar tenant.

**Validaciones**

- Un usuario no puede seleccionar un tenant al que no pertenece.
- El token no debe permitir alterar tenant desde el cliente.
- Los endpoints deben verificar tenant desde el usuario autenticado.

### HU-P1-003 - CRUD de usuarios por tenant

Como administrador de empresa, quiero crear, editar, activar, desactivar y bloquear usuarios para administrar agentes, supervisores y admins.

**Criterios de aceptacion**

- Existe endpoint `POST /users`.
- Existe endpoint `PATCH /users/:id`.
- Existe endpoint para cambiar estado `ACTIVE`, `DISABLED`, `LOCKED`.
- Existe endpoint para asignar roles.
- Se puede filtrar por estado, rol y texto.
- El email es unico por tenant.

**Validaciones**

- Password temporal cumple minimo de seguridad.
- No se puede desactivar el ultimo administrador del tenant.
- No se puede editar usuario de otro tenant.
- No se expone `passwordHash` en ninguna respuesta.

### HU-P1-004 - Invitacion de usuario y password inicial

Como administrador, quiero invitar usuarios con una contrasena temporal para que entren sin compartir credenciales manualmente.

**Criterios de aceptacion**

- Se genera token de invitacion con expiracion.
- Usuario invitado queda en estado `INVITED` o equivalente.
- Al aceptar invitacion define contrasena final.
- Token usado queda invalidado.

**Validaciones**

- Token expirado no funciona.
- Token ya usado no funciona.
- Password debe cumplir longitud, complejidad y confirmacion.

### HU-P1-005 - Refresh token rotativo

Como usuario autenticado, quiero mantener sesion segura sin reloguearme constantemente.

**Criterios de aceptacion**

- Login emite access token y refresh token.
- Refresh rota el token anterior.
- Logout revoca refresh token.
- Sesiones vencidas devuelven 401 claro.

**Validaciones**

- Refresh token reutilizado invalida la familia de tokens.
- Token revocado no permite renovar sesion.
- Access token expira segun configuracion.

### HU-P1-006 - Recuperacion de contrasena admin

Como usuario interno, quiero recuperar mi acceso cuando olvido la contrasena.

**Criterios de aceptacion**

- Endpoint solicita recuperacion por email.
- Se genera token de un solo uso.
- Endpoint permite definir nueva contrasena.
- Se audita el evento.

**Validaciones**

- No revela si el email existe.
- Token expira.
- Password nueva no puede ser igual a la anterior si hay historial disponible.

### HU-P1-007 - MFA basico por usuario

Como administrador, quiero activar MFA para usuarios sensibles para reducir riesgo de acceso indebido.

**Criterios de aceptacion**

- Campo `mfaEnabled` se puede activar/desactivar.
- Login detecta usuarios con MFA.
- Existe flujo para validar codigo OTP o adaptador futuro.
- UI muestra estado MFA.

**Validaciones**

- Usuario con MFA no obtiene sesion completa sin segundo factor.
- Desactivar MFA exige permiso administrativo.

### HU-P1-008 - Catalogo de permisos

Como superadministrador, quiero administrar un catalogo claro de permisos por modulo para controlar acceso real.

**Criterios de aceptacion**

- Permisos cubren: tenants, usuarios, roles, conversaciones, tickets, flujos, Zendesk, integraciones, auditoria, reportes.
- Seed crea permisos base.
- Permisos tienen `module`, `action`, `code`, `description`.
- UI agrupa permisos por modulo.

**Validaciones**

- No se permite duplicar `code`.
- No se eliminan permisos del sistema si estan asignados.

### HU-P1-009 - CRUD de roles

Como administrador de empresa, quiero crear y editar roles por tenant para ajustar permisos a agentes, supervisores y administradores.

**Criterios de aceptacion**

- Crear rol con nombre, descripcion y permisos.
- Editar permisos de un rol.
- Duplicar rol existente.
- Desactivar rol sin borrar historial.
- Roles sistema quedan protegidos.

**Validaciones**

- No se puede quitar permisos criticos al ultimo rol administrador.
- No se puede editar rol de otro tenant.
- Cambios de permisos quedan auditados.

### HU-P1-010 - Guard de permisos en API

Como plataforma, quiero bloquear endpoints segun permisos para evitar acceso indebido.

**Criterios de aceptacion**

- Todos los endpoints administrativos usan `@Permissions`.
- `PermissionsGuard` valida permisos desde JWT o base.
- Respuesta 403 incluye codigo estable.
- Endpoints publicos quedan marcados explicitamente con `@Public`.

**Validaciones**

- Usuario sin permiso no puede listar usuarios.
- Usuario sin permiso no puede crear roles.
- Usuario sin permiso no puede ver auditoria.
- Tests cubren 401, 403 y acceso permitido.

### HU-P1-011 - Auditoria inmutable

Como auditor, quiero ver cambios y acciones sensibles para trazabilidad.

**Criterios de aceptacion**

- Se registra crear/editar usuarios, roles, permisos, tenants, integraciones y tickets.
- Log incluye actor, tenant, entidad, accion, timestamp y metadata.
- No permite editar ni borrar logs desde API publica.
- UI lista auditoria con filtros.

**Validaciones**

- Metadata no guarda secretos en claro.
- Logs estan filtrados por tenant.
- Superadmin puede filtrar por tenant.

### HU-P1-012 - Seguridad de datos sensibles

Como plataforma, quiero enmascarar documentos, telefonos y campos sensibles para cumplir buenas practicas.

**Criterios de aceptacion**

- Documentos se guardan hasheados y enmascarados cuando aplique.
- UI muestra documento parcial.
- Logs no guardan documento completo.
- Exportaciones respetan permisos.

**Validaciones**

- No aparece documento completo en respuestas de contactos.
- No aparece token Zendesk ni credenciales de APIs en logs.

### HU-P1-013 - Gestion de configuracion por tenant

Como administrador, quiero configurar datos operativos del tenant Apostala para adaptar productos, canales y SLA.

**Criterios de aceptacion**

- Config por tenant incluye pais, timezone, productos activos, canales activos y SLA base.
- Apostala tiene productos Megaloto y Quiniela activos en fase 1.
- Deportivas queda como producto fase 2 deshabilitado.
- Config se puede consultar desde flujos IA.

**Validaciones**

- No se puede habilitar canal sin credenciales minimas.
- Cambios quedan auditados.

### HU-P1-014 - Modelo de canales

Como administrador, quiero configurar web chat, Instagram Direct y WhatsApp BSP para saber que canales estan disponibles.

**Criterios de aceptacion**

- Modelo `ChannelConfig` o equivalente por tenant.
- Campos por canal: tipo, estado, credenciales referenciadas, health, ultimo error.
- API para listar y cambiar estado.
- UI muestra salud del canal.

**Validaciones**

- No se guardan secretos en claro si se implementa storage de secretos.
- Canal inactivo no procesa mensajes entrantes.

### HU-P1-015 - Permisos frontend por ruta

Como usuario, quiero ver solo modulos permitidos para evitar confusion y accesos fallidos.

**Criterios de aceptacion**

- Sidebar filtra rutas por permisos.
- Botones sensibles se ocultan o deshabilitan segun permiso.
- Acceso directo a ruta no permitida muestra 403.
- La UI no sustituye el guard backend.

**Validaciones**

- Agente no ve roles/permisos.
- Supervisor ve reportes y conversaciones.
- Admin ve usuarios, roles e integraciones.

## Persona 2 - Flujos IA, Zendesk e integraciones Apostala

### HU-P2-001 - Normalizacion de flujos Apostala Paraguay

Como equipo de producto, quiero adaptar los flujos actuales a Apostala Paraguay para no mezclar copy, regulacion ni datos de Colombia.

**Criterios de aceptacion**

- Se revisan todos los markdown en `apps/api/src/modules/ai/flows`.
- Se reemplazan referencias incorrectas a Colombia cuando no apliquen.
- Se usan productos Megaloto y Quiniela para fase 1.
- Deportivas queda marcada como fase 2.
- Tono ajustado a espanol paraguayo profesional.

**Validaciones**

- No queda copy que prometa acciones no soportadas.
- No queda instruccion de pedir datos sensibles innecesarios.
- No queda producto no habilitado en fase 1 dentro del router principal.

### HU-P2-002 - Flujo 0: agente enrutador

Como cliente, quiero que mi primer mensaje sea entendido y enviado al flujo correcto sin repetir informacion.

**Criterios de aceptacion**

- Detecta categorias: cuenta, premio/ticket, anulacion, punto de venta, asesor humano, otro.
- Pide aclaracion maximo 2 veces si la intencion es ambigua.
- Enruta a los flujos 1-6.
- Registra intencion, confianza y flujo destino.
- Si falla, crea ticket Zendesk `[sin-clasificar]`.

**Validaciones**

- Mensaje ambiguo escala despues de 2 intentos.
- Mensaje claro de premio va a Flujo 2.
- Mensaje de anulacion va a Flujo 5.
- Mensaje de asesor va a Flujo 6.

### HU-P2-003 - Flujo 1: validacion de identidad

Como cliente, quiero validar mi identidad de forma segura para recibir informacion sensible.

**Criterios de aceptacion**

- Solicita telefono o documento segun canal/contexto.
- Consulta API Megaloto o Quiniela.
- No expone datos sensibles.
- Marca conversacion/contacto como verificado durante la sesion.
- Si no encuentra usuario, pide segundo metodo.
- Si falla segundo metodo, escala.

**Validaciones**

- Telefono/documento incorrecto no permite consultar premios.
- Usuario encontrado muestra confirmacion segura, no datos completos.
- Resultado queda auditado.

### HU-P2-004 - Flujo 1B: cuenta bloqueada

Como cliente con cuenta bloqueada, quiero recibir orientacion y un caso de soporte sin que la IA intente desbloquearme.

**Criterios de aceptacion**

- Detecta login, bloqueo, no puedo ingresar.
- Valida identidad primero.
- Si cuenta bloqueada crea ticket Zendesk `[cuenta-bloqueada]` y `[urgente]`.
- Informa numero de caso y tiempo estimado.
- No realiza restore de credenciales desde chat.

**Validaciones**

- Cuenta bloqueada siempre escala.
- Cuenta activa redirige a guia de recuperacion/login.
- Ticket incluye producto, canal, usuario verificado y transcript.

### HU-P2-005 - Flujo 2: consulta de ticket y premio pendiente

Como cliente, quiero consultar el estado de un ticket de premio para saber si esta pagado, pendiente o vencido.

**Criterios de aceptacion**

- Ejecuta validacion de identidad.
- Solicita numero de radicado/ticket.
- Consulta API del cliente.
- Responde estado `pagado`, `pendiente en tiempo`, `no pagado fuera de tiempo`.
- Si esta fuera de tiempo activa Flujo 3.
- Si no existe, permite reingreso y luego escala.

**Validaciones**

- Ticket de otro usuario no se informa.
- Ticket inexistente crea ticket Zendesk `[ticket-no-encontrado]` si falla segundo intento.
- Respuesta no usa campos tecnicos crudos.

### HU-P2-006 - Flujo 3: premio no pagado urgente

Como cliente con premio vencido no pagado, quiero que el caso se escale automaticamente sin tener que insistir.

**Criterios de aceptacion**

- Valida politica de pago contra API o configuracion.
- Calcula dias vencidos.
- Si esta dentro de plazo, informa y ofrece escalar.
- Si esta fuera de plazo, escala automaticamente.
- Crea ticket Zendesk urgente.
- Notifica backoffice por panel y canal configurado.

**Validaciones**

- Fuera de plazo no espera confirmacion del cliente.
- Ticket contiene radicado, monto, dias vencido, producto y transcript.
- SLA objetivo queda en 4 horas habiles.

### HU-P2-007 - Flujo 4: soporte punto de venta y vendedor

Como vendedor o punto fisico, quiero recibir soporte operativo o reportar incidencias tecnicas.

**Criterios de aceptacion**

- Identifica vendedor por codigo, canal o dato configurado.
- Clasifica FAQ operativo, incidencia tecnica o anulacion.
- FAQ se responde automaticamente.
- Incidencia crea registro interno y ticket Zendesk.
- Anulacion redirige a Flujo 5.

**Validaciones**

- Incidencia tecnica usa tags `[punto-venta]` y `[incidencia-tecnica]`.
- Ticket se asigna a cola TI del cliente.
- No se responde informacion interna sensible a cliente final.

### HU-P2-008 - Flujo 5: recepcion de anulaciones

Como cliente o vendedor, quiero solicitar una anulacion con datos completos para que Kodexa o soporte avanzado la procese.

**Criterios de aceptacion**

- Valida identidad obligatoriamente.
- Solicita numero de ticket, fecha, monto y producto.
- Consulta si el ticket existe y es anulable.
- Genera objeto estructurado para Kodexa.
- Crea ticket Zendesk `[anulacion]` `[kodexa]`.
- Informa numero de caso y tiempo estimado.

**Validaciones**

- No promete anulacion aprobada.
- No escala si faltan campos minimos; primero solicita datos.
- Ticket incluye todos los campos que Kodexa requiere.

### HU-P2-009 - Flujo 6: escalamiento manual a humano

Como usuario, quiero pedir un asesor humano en cualquier momento.

**Criterios de aceptacion**

- Detecta frases de asesor humano.
- Empaqueta contexto completo.
- Si hay ticket del flujo, lo actualiza.
- Si no hay ticket, crea uno.
- Cambia conversacion a estado de espera humana.
- Informa tiempo estimado y numero de caso.

**Validaciones**

- No pide repetir informacion ya entregada.
- Transcript se agrega como nota interna.
- Supervisor recibe alerta si esta configurado.

### HU-P2-010 - Integracion Zendesk: cliente API

Como sistema, quiero crear y actualizar tickets en Zendesk para que los agentes trabajen desde su bandeja actual.

**Criterios de aceptacion**

- Servicio configurable por tenant.
- Usa Bearer Token.
- Implementa `POST /api/v2/tickets`.
- Implementa `PUT /api/v2/tickets/{id}`.
- Implementa `POST /api/v2/tickets/{id}/comments`.
- Maneja errores y retries.

**Validaciones**

- Token no aparece en logs.
- Error 401/403 marca integracion como degradada.
- Timeout no bloquea indefinidamente el flujo.

### HU-P2-011 - Mapeo de tags y custom fields Zendesk

Como administrador, quiero configurar tags y campos Zendesk por flujo para que la bandeja quede ordenada.

**Criterios de aceptacion**

- Tags base: `bheex-auto`, `megaloto`, `quiniela`, `escalado-ia`.
- Tags por flujo: `sin-clasificar`, `cuenta-bloqueada`, `ticket-no-encontrado`, `premio-no-pagado`, `punto-venta`, `incidencia-tecnica`, `anulacion`, `kodexa`, `urgente`.
- Custom fields: canal_origen, producto, usuario_verificado, intencion_ia, nivel_urgencia.
- Configurable por tenant.

**Validaciones**

- Si falta custom field obligatorio, se registra error accionable.
- Los tags no se duplican.
- Producto siempre es Megaloto, Quiniela o Deportivas fase 2.

### HU-P2-012 - Sincronizacion de estado Zendesk

Como supervisor, quiero ver en Bheex cuando un ticket Zendesk cambia de estado.

**Criterios de aceptacion**

- Endpoint/webhook para recibir cambios de Zendesk.
- Mapea estados Zendesk a estados internos.
- Actualiza ticket local.
- Actualiza metricas y dashboard.

**Validaciones**

- Evento duplicado es idempotente.
- Evento de otro tenant no modifica datos.
- Error de payload queda auditado.

### HU-P2-013 - APIs cliente Megaloto y Quiniela

Como IA, quiero consultar identidad, tickets, premios y politicas de pago de Megaloto/Quiniela.

**Criterios de aceptacion**

- Cliente API por producto.
- Endpoints configurables por tenant.
- Metodos: buscar usuario, consultar ticket, consultar politica de pago, registrar incidencia.
- Mocks locales para desarrollo si no hay API real.

**Validaciones**

- Falla de API escala o responde degradacion segun flujo.
- No se mezclan datos entre productos.
- Respuesta externa se normaliza a DTO interno.

### HU-P2-014 - Adaptadores de herramientas IA

Como motor IA, quiero ejecutar herramientas controladas para consultar datos y crear tickets.

**Criterios de aceptacion**

- Herramientas: `get_customer`, `get_ticket_status`, `create_zendesk_ticket`, `update_zendesk_ticket`, `register_pos_incident`, `assign_manual_review`.
- Cada herramienta valida tenant.
- Cada herramienta registra `ToolCall`.
- El agente recibe resultado normalizado.

**Validaciones**

- Herramienta no disponible devuelve error recuperable.
- ToolCall no guarda secretos.
- Errores tienen codigo y mensaje legible.

### HU-P2-015 - Configuracion de agentes IA

Como administrador, quiero configurar los 5 agentes del plan profesional para controlar comportamiento por producto.

**Criterios de aceptacion**

- Agente Soporte General.
- Agente de Cuentas.
- Agente Premios y Tickets.
- Agente Punto de Venta.
- Agente Soporte Tecnico interno.
- Cada agente tiene prompt, intenciones, flujos permitidos, umbral de escalamiento y estado.

**Validaciones**

- No se puede publicar agente sin flujo asociado.
- Agente deshabilitado no recibe conversaciones.
- Cambio de prompt queda versionado o auditado.

### HU-P2-016 - Versionado de flujos

Como administrador, quiero versionar flujos para probar cambios sin romper produccion.

**Criterios de aceptacion**

- Flujo tiene version, estado `draft`, `published`, `archived`.
- Solo una version publicada por tenant/flujo.
- Cambios generan nueva version.
- UI permite ver version activa.

**Validaciones**

- No se puede archivar version activa sin publicar otra.
- No se ejecutan drafts en conversaciones reales.

### HU-P2-017 - Metricas de automatizacion

Como gerente, quiero medir automatizacion, primera respuesta, escalamiento y tickets por producto.

**Criterios de aceptacion**

- Mide tasa de automatizacion.
- Mide primera respuesta IA con objetivo < 30 segundos.
- Mide resolucion humana con objetivo < 4 horas.
- Mide conversaciones escaladas.
- Mide tickets por Megaloto vs Quiniela.

**Validaciones**

- Metricas excluyen datos de otros tenants.
- Eventos duplicados no inflan conteos.

### HU-P2-018 - Canales entrantes fase 1

Como sistema, quiero recibir mensajes desde web chat, Instagram Direct y WhatsApp BSP con un formato comun.

**Criterios de aceptacion**

- DTO canonico de mensaje entrante.
- Webhook WhatsApp/BSP normalizado.
- Web chat normalizado.
- Instagram Direct preparado o stub configurado.
- Todos crean/actualizan contacto, conversacion y mensaje.

**Validaciones**

- Idempotencia por provider message id.
- Canal desconocido se rechaza con error controlado.
- Conversacion conserva `channel`.

## Persona 3 - Frontend, experiencia visual y validaciones

### HU-P3-001 - Redisenio del shell operativo

Como agente, quiero una interfaz sobria, rapida y clara para operar conversaciones y tickets sin distracciones.

**Criterios de aceptacion**

- Sidebar con secciones: Operacion, Clientes, WhatsApp y marketing, Negocio, IA y conocimiento, Administracion.
- Topbar con tenant, buscador global, salud de canales, cola/SLA, notificaciones y usuario.
- Layout responsive desktop-first.
- Estado activo visible.
- Modo colapsado con tooltips.

**Validaciones**

- No hay texto solapado en 1366px ni 1920px.
- Sidebar no oculta acciones principales.
- Rutas sin permiso no se muestran.

### HU-P3-002 - Limpieza visual de paleta y componentes

Como usuario, quiero una UI consistente y profesional para confiar en la herramienta.

**Criterios de aceptacion**

- Se define sistema visual con tokens de color, tipografia, spacing, radius y estados.
- Se elimina dependencia de paletas demo inconsistentes.
- Cards solo para elementos repetidos, paneles y herramientas.
- Tablas y formularios usan componentes compartidos.
- Badges de estado son consistentes.

**Validaciones**

- No domina una sola familia de color.
- Contraste cumple AA en texto principal.
- Botones no cambian tamano al cargar.

### HU-P3-003 - Login funcional y estado de sesion

Como usuario interno, quiero iniciar sesion y recuperar mi sesion al refrescar.

**Criterios de aceptacion**

- Pantalla login conectada a API.
- Guarda access token y usuario.
- Redirige al dashboard.
- Muestra error claro en credenciales invalidas.
- Logout limpia sesion.

**Validaciones**

- Usuario no autenticado no entra al dashboard.
- Token expirado redirige a login.
- Error de red no se confunde con credenciales invalidas.

### HU-P3-004 - Selector de tenant

Como usuario multi-tenant, quiero cambiar de empresa desde la topbar.

**Criterios de aceptacion**

- Muestra tenant activo.
- Lista tenants permitidos.
- Cambiar tenant recarga modulos.
- Persiste seleccion.

**Validaciones**

- Usuario de un solo tenant no ve selector complejo.
- Tenant suspendido muestra estado y bloquea operacion.

### HU-P3-005 - Dashboard operativo real

Como supervisor, quiero ver salud operativa del dia para priorizar trabajo.

**Criterios de aceptacion**

- KPIs: conversaciones abiertas, clientes esperando, SLA vencidos, tickets abiertos, reclamos criticos, automatizacion IA, primera respuesta, resolucion.
- Graficos: volumen por hora, intenciones frecuentes, IA vs humano, tickets por categoria.
- Paneles: alertas criticas, agentes conectados, integraciones con error, cola sin asignar.
- Filtros: fecha, canal, cola, agente, producto.

**Validaciones**

- Sin datos muestra empty state accionable.
- Cargando muestra skeleton estable.
- Error de API muestra retry.

### HU-P3-006 - Inbox de conversaciones redisenado

Como agente, quiero atender conversaciones en una vista de tres columnas.

**Criterios de aceptacion**

- Columna izquierda: lista con filtros y estados.
- Centro: chat con mensajes, notas internas, adjuntos y estados.
- Derecha: contexto del cliente, identidad, tickets, premios, comprobantes, auditoria rapida.
- Composer soporta respuesta, nota interna, adjunto, plantilla y sugerencia IA.
- Acciones: asignarme, transferir, crear ticket, escalar, cerrar.

**Validaciones**

- Lista no se descuadra con mensajes largos.
- Chat mantiene scroll correcto.
- Acciones sensibles respetan permisos.

### HU-P3-007 - Detalle de conversacion

Como agente, quiero abrir una conversacion y ver todo el contexto sin pedir datos repetidos.

**Criterios de aceptacion**

- Carga mensajes reales.
- Muestra transcript y eventos de sistema.
- Muestra intencion IA y confianza.
- Muestra flujo activo.
- Muestra ticket Zendesk asociado si existe.

**Validaciones**

- Conversation id invalido muestra 404.
- Conversacion de otro tenant devuelve 403/404 seguro.

### HU-P3-008 - Panel de tickets operativo

Como agente, quiero gestionar tickets con SLA, prioridad y estado.

**Criterios de aceptacion**

- Tabla con filtros por estado, prioridad, producto, canal, SLA y asignado.
- Drawer de detalle con transcript, contacto, Zendesk id y acciones.
- Crear ticket manual.
- Cambiar estado.
- Ver historial de comentarios.

**Validaciones**

- No se puede cerrar ticket sin resolucion.
- Prioridad urgente destaca visualmente.
- Acciones se deshabilitan si Zendesk esta degradado.

### HU-P3-009 - Pantalla roles y permisos editable

Como administrador, quiero administrar roles y permisos desde UI.

**Criterios de aceptacion**

- Lista roles.
- Crear rol.
- Editar rol.
- Duplicar rol.
- Asignar permisos por matriz.
- Ver usuarios asignados.

**Validaciones**

- No permite guardar rol sin nombre.
- No permite quitar permisos criticos del ultimo admin.
- Muestra error backend 403 de forma legible.

### HU-P3-010 - Pantalla gestion de usuarios

Como administrador, quiero administrar agentes, supervisores y admins.

**Criterios de aceptacion**

- Lista usuarios con filtros.
- Crear usuario/invitacion.
- Editar nombre, email, estado y roles.
- Bloquear/desbloquear.
- Ver MFA.
- Resetear invitacion.

**Validaciones**

- Email invalido no permite guardar.
- Estado bloqueado muestra razon/campo de nota si existe.
- Usuario de otro tenant no aparece.

### HU-P3-011 - Pantalla tenants para superadmin

Como superadmin, quiero administrar tenants y su estado.

**Criterios de aceptacion**

- Lista tenants.
- Crear tenant.
- Editar configuracion base.
- Suspender/reactivar.
- Ver usuarios, canales, productos y estado de integraciones.

**Validaciones**

- Solo superadmin accede.
- Suspender tenant pide confirmacion.

### HU-P3-012 - Pantalla integraciones

Como administrador, quiero configurar Zendesk, APIs Megaloto/Quiniela y canales.

**Criterios de aceptacion**

- Cards por integracion con estado.
- Formulario Zendesk: subdominio/base URL, token, grupos, custom fields.
- Formulario APIs cliente: base URL, auth ref, producto.
- Boton probar conexion.
- Muestra ultimo error.

**Validaciones**

- No muestra token completo despues de guardar.
- Test conexion no guarda cambios no confirmados.
- Error de conexion muestra detalle accionable.

### HU-P3-013 - Constructor/listado de flujos IA

Como administrador, quiero ver y publicar los flujos 0-6 de Apostala.

**Criterios de aceptacion**

- Lista flujos con estado y version.
- Detalle por flujo con pasos, reglas, herramientas y escalamiento.
- Boton publicar draft.
- Boton probar flujo con mensaje simulado.
- Visualiza tags Zendesk y custom fields asociados.

**Validaciones**

- No se publica flujo sin herramientas requeridas.
- No se publica si faltan tags obligatorios.
- Prueba de flujo no crea ticket real salvo modo explicitamente activado.

### HU-P3-014 - Visualizacion de ejecuciones IA

Como supervisor, quiero auditar que hizo la IA en cada conversacion.

**Criterios de aceptacion**

- Lista `AgentRun`.
- Detalle muestra nodos, herramienta llamada, latencia, costo, decision y errores.
- Filtros por flujo, estado, escalado, fecha y conversacion.
- Link a conversacion y ticket.

**Validaciones**

- No muestra prompts con secretos.
- Error de herramienta se ve con codigo y mensaje.

### HU-P3-015 - Pantalla auditoria

Como auditor, quiero revisar acciones sensibles de usuarios, IA y sistema.

**Criterios de aceptacion**

- Tabla con filtros por actor, accion, entidad, fecha y tenant.
- Detalle de metadata en formato legible.
- Export limitado por permiso.
- Busqueda por correlation id.

**Validaciones**

- Usuario sin permiso no ve auditoria.
- Metadata sensible aparece enmascarada.

### HU-P3-016 - Buscador global

Como agente, quiero buscar telefono, documento, ticket, conversacion o comprobante desde cualquier pantalla.

**Criterios de aceptacion**

- Campo en topbar.
- Resultados agrupados por tipo.
- Navega al detalle.
- Respeta permisos.

**Validaciones**

- No busca con menos de 3 caracteres salvo ticket exacto.
- Documento se consulta de forma segura y enmascarada.

### HU-P3-017 - Estados vacios y errores productivos

Como usuario, quiero entender que hacer cuando no hay datos o algo falla.

**Criterios de aceptacion**

- Empty states por modulo con accion primaria.
- Errores con retry.
- Mensajes diferencian 401, 403, 404, 500 y error de red.
- Formularios conservan datos ante error.

**Validaciones**

- No hay pantallas en blanco.
- No se muestra stack trace al usuario final.

### HU-P3-018 - Responsive y accesibilidad base

Como usuario, quiero que la app sea usable en laptop y pantallas grandes.

**Criterios de aceptacion**

- 1366x768, 1440x900 y 1920x1080 soportados.
- Componentes con focus visible.
- Inputs tienen labels.
- Icon buttons tienen `aria-label` o tooltip.
- Tablas tienen overflow controlado.

**Validaciones**

- Navegacion con teclado en formularios criticos.
- No hay botones con texto cortado.

## Historias de validacion transversales

### HU-VAL-001 - Validacion end-to-end de login y permisos

Como QA, quiero validar login, roles y permisos para asegurar que cada perfil ve y hace solo lo permitido.

**Criterios de aceptacion**

- Casos para agente, supervisor, admin tenant y superadmin.
- Valida rutas visibles.
- Valida botones visibles.
- Valida endpoints protegidos.

**Casos minimos**

- Agente no accede a roles.
- Supervisor accede a conversaciones, tickets y reportes.
- Admin tenant crea usuarios y roles.
- Superadmin crea tenants.

### HU-VAL-002 - Validacion aislamiento multi-tenant

Como QA, quiero comprobar que datos de un tenant no aparecen en otro.

**Criterios de aceptacion**

- Seed con dos tenants.
- Usuarios separados.
- Conversaciones separadas.
- Tickets separados.
- Auditoria separada.

**Casos minimos**

- Usuario tenant A no lista contactos tenant B.
- Cambiar tenant recarga dashboard.
- API rechaza ids de otro tenant.

### HU-VAL-003 - Validacion de Flujo 0 router

Como QA, quiero probar el enrutamiento de intenciones para asegurar que cada mensaje abre el flujo correcto.

**Casos minimos**

- "No puedo entrar a mi cuenta" -> Flujo 1.
- "Quiero saber mi premio" -> Flujo 2.
- "No me pagaron el premio" -> Flujo 3 si aplica.
- "Soy vendedor y tengo problema en el punto" -> Flujo 4.
- "Quiero anular una apuesta" -> Flujo 5.
- "Quiero hablar con asesor" -> Flujo 6.
- Mensaje ambiguo -> aclaracion y luego Zendesk si falla.

### HU-VAL-004 - Validacion de identidad

Como QA, quiero probar datos correctos, incorrectos y ausentes antes de entregar informacion sensible.

**Casos minimos**

- Usuario encontrado por telefono.
- Usuario encontrado por documento.
- Usuario no encontrado pide segundo metodo.
- Segundo metodo fallido escala.
- Datos sensibles no se muestran completos.

### HU-VAL-005 - Validacion de premio no pagado

Como QA, quiero validar que premios dentro y fuera de plazo tengan comportamiento distinto.

**Casos minimos**

- Premio pagado informa fecha/monto permitido.
- Premio pendiente dentro de plazo no escala automaticamente.
- Premio fuera de plazo escala urgente.
- Ticket inexistente pide reingreso.
- Segundo error crea Zendesk `[ticket-no-encontrado]`.

### HU-VAL-006 - Validacion de anulaciones

Como QA, quiero validar que la anulacion capture datos completos sin prometer aprobacion.

**Casos minimos**

- Faltan datos -> bot pregunta campos faltantes.
- Ticket no anulable -> responde razon permitida y escala si aplica.
- Ticket anulable -> crea caso estructurado Zendesk/Kodexa.
- Respuesta confirma recepcion, no aprobacion.

### HU-VAL-007 - Validacion Zendesk

Como QA, quiero validar creacion, actualizacion y comentarios en Zendesk.

**Casos minimos**

- Ticket creado con tags correctos.
- Comentario contiene transcript.
- Actualizacion no duplica tags.
- Error 401 marca integracion degradada.
- Timeout crea evento de error y no pierde conversacion.

### HU-VAL-008 - Validacion de notificaciones y SLA

Como QA, quiero validar que escalaciones urgentes generen alertas y fechas limite.

**Casos minimos**

- Premio no pagado fuera de plazo crea SLA 4 horas habiles.
- Supervisor recibe alerta en panel.
- Ticket urgente aparece destacado.
- SLA vencido aparece en dashboard.

### HU-VAL-009 - Validacion UI visual

Como QA, quiero validar que el redisenio no tenga problemas de legibilidad, cortes ni solapamientos.

**Casos minimos**

- Screenshot 1366x768 dashboard.
- Screenshot 1440x900 inbox.
- Screenshot 1920x1080 roles/permisos.
- Screenshot de modal/formulario de usuario.
- Verificar contraste de textos principales.

### HU-VAL-010 - Validacion de formularios

Como QA, quiero probar formularios administrativos para evitar datos invalidos.

**Casos minimos**

- Crear usuario sin email.
- Crear usuario con email invalido.
- Crear rol sin nombre.
- Guardar rol sin permisos.
- Configurar Zendesk sin token.
- Crear tenant con nombre duplicado.

### HU-VAL-011 - Validacion de auditoria

Como auditor, quiero comprobar que acciones sensibles quedan trazadas.

**Casos minimos**

- Crear usuario genera auditoria.
- Cambiar permisos genera auditoria.
- Crear ticket Zendesk genera auditoria.
- Validacion de identidad genera auditoria.
- Consultar premio genera auditoria.

### HU-VAL-012 - Validacion de metricas

Como gerente, quiero comprobar que las metricas del dashboard salen de eventos reales.

**Casos minimos**

- Conversacion automatizada incrementa tasa IA.
- Escalacion incrementa conversaciones escaladas.
- Ticket urgente incrementa pendientes criticos.
- Primera respuesta mide tiempo real desde mensaje entrante.
- Filtros por producto no mezclan Megaloto y Quiniela.

## Orden recomendado de trabajo

### Semana 1

- P1: HU-P1-001 a HU-P1-010.
- P2: HU-P2-001 a HU-P2-004 y HU-P2-010.
- P3: HU-P3-001 a HU-P3-004 y HU-P3-017.
- Validacion: HU-VAL-001, HU-VAL-002, HU-VAL-003.

### Semana 2

- P1: HU-P1-011 a HU-P1-015.
- P2: HU-P2-005 a HU-P2-012.
- P3: HU-P3-005 a HU-P3-010.
- Validacion: HU-VAL-004 a HU-VAL-008.

### Semana 3

- P2: HU-P2-013 a HU-P2-018.
- P3: HU-P3-011 a HU-P3-016 y HU-P3-018.
- Todos: estabilizacion, pruebas, UAT y ajustes visuales.
- Validacion: HU-VAL-009 a HU-VAL-012.

## Dependencias criticas externas

- Confirmar acceso API REST Zendesk de Apostala.
- Confirmar token, subdominio, grupos, tags y custom fields de Zendesk.
- Recibir endpoints de prueba Megaloto y Quiniela.
- Confirmar formato real de radicado/ticket.
- Confirmar reglas de plazo de pago y anulacion.
- Confirmar canal WhatsApp BSP autorizado.
- Confirmar alcance de Instagram Direct fase 1.

## Riesgos

- Sin API Zendesk habilitada, los flujos de escalamiento deben quedar en modo mock o cola local.
- Sin APIs Megaloto/Quiniela, la validacion de identidad y premios no puede ser real.
- Si no se corrige el aislamiento multi-tenant, cualquier avance funcional queda bloqueado para produccion.
- Si los flujos actuales mantienen copy de Colombia, puede haber mensajes incorrectos para Apostala Paraguay.
- Si el frontend queda con datos demo, no se puede usar para UAT operativo.

