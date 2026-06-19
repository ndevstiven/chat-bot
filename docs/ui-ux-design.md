# Diseno UX/UI

## Plataforma SaaS de atencion al cliente para juegos de suerte y azar

### 1. Enfoque De Experiencia

La plataforma debe sentirse como un centro de comando operativo: densa, clara, rapida y confiable. El usuario principal trabaja bajo presion, atiende multiples conversaciones y consulta informacion sensible, por lo que la interfaz debe priorizar velocidad, contexto y control.

Principios:

- Menos navegacion, mas contexto en pantalla.
- Acciones frecuentes siempre visibles.
- Estados operativos con color y jerarquia consistente.
- Informacion sensible enmascarada por defecto.
- IA como copiloto, no como caja negra.
- Auditoria visible en acciones criticas.
- Experiencia optimizada para agentes en escritorio.

### 2. Layout General

```txt
+--------------------------------------------------------------------------------+
| Topbar: tenant, buscador global, estado WhatsApp, notificaciones, usuario       |
+----------------------+---------------------------------------------------------+
| Menu lateral         | Contenido principal                                     |
|                      |                                                         |
| Dashboard            | Header de pantalla                                      |
| Conversaciones       | Filtros / acciones primarias                            |
| Mensajeria           | Tabla, tablero, constructor o panel de trabajo          |
| Campanas             | Panel lateral contextual cuando aplique                 |
| ...                  |                                                         |
+----------------------+---------------------------------------------------------+
```

### 3. Menu Lateral

El menu debe ser fijo, colapsable y con agrupacion visual por dominio.

Secciones sugeridas:

```txt
Operacion
  Dashboard
  Conversaciones
  Mensajeria
  Tickets
  Reclamos

Clientes
  Contactos
  Audiencias
  Encuestas

WhatsApp y marketing
  Campanas
  Plantillas
  Canales

Negocio
  Apuestas y Juegos
  Comprobantes
  Facturacion
  Pagos y Premios

IA y conocimiento
  Base de conocimiento
  Flujos de IA

Administracion
  Agentes
  Reportes
  Integraciones
  Roles y permisos
  Auditoria
  Configuracion
```

Comportamiento:

- Icono por modulo.
- Badge para pendientes: conversaciones, tickets, reclamos, campanas con error.
- Estado activo claramente marcado.
- Buscador rapido de modulo con atajo de teclado.
- Modo colapsado con tooltips.

### 4. Topbar Global

Componentes:

- Selector de tenant si el usuario tiene acceso a varias empresas.
- Buscador global por telefono, documento, ticket, conversacion o comprobante.
- Indicador de salud de WhatsApp.
- Indicador de cola: conversaciones en espera, SLA vencidos.
- Boton `Nueva accion` para crear ticket, contacto, campana o plantilla.
- Centro de notificaciones.
- Menu de usuario: perfil, estado, ayuda, cerrar sesion.

Estados:

- WhatsApp conectado.
- WhatsApp con degradacion.
- WhatsApp desconectado.
- Integraciones internas con error.
- IA degradada o en modo fallback.

### 5. Dashboard

Objetivo: mostrar salud operativa y prioridades del dia.

Componentes:

- KPIs principales:
  - Conversaciones abiertas.
  - Clientes esperando.
  - SLA vencidos.
  - Tickets abiertos.
  - Reclamos criticos.
  - Automatizacion por IA.
  - Tiempo promedio de primera respuesta.
  - Tiempo promedio de resolucion.

- Graficos:
  - Volumen de conversaciones por hora.
  - Intenciones mas frecuentes.
  - IA vs agente humano.
  - Tickets por categoria.
  - Campanas activas.

- Paneles:
  - Alertas criticas.
  - Agentes conectados.
  - Integraciones con errores.
  - Cola de conversaciones sin asignar.

Botones:

- `Ver conversaciones en espera`.
- `Ver SLA vencidos`.
- `Exportar reporte`.
- `Configurar dashboard`.

Filtros:

- Fecha.
- Canal.
- Cola.
- Agente.
- Sucursal.
- Categoria.

### 6. Conversaciones

Objetivo: bandeja principal de atencion.

Layout recomendado:

```txt
+----------------------+------------------------------+-------------------------+
| Lista conversaciones | Chat                         | Contexto del cliente    |
|                      |                              |                         |
| filtros              | mensajes                     | datos, tickets, pagos   |
| conversaciones       | composer                     | apuestas, notas, IA     |
+----------------------+------------------------------+-------------------------+
```

Lista de conversaciones:

- Avatar o inicial.
- Nombre o telefono.
- Ultimo mensaje.
- Canal.
- Estado.
- Prioridad.
- Intencion detectada.
- Tiempo esperando.
- Badge de SLA.
- Agente asignado.

Filtros:

- Todas.
- Sin asignar.
- Mis conversaciones.
- En espera de cliente.
- En espera externa.
- Escaladas por IA.
- SLA vencido.
- Por canal.
- Por etiqueta.
- Por intencion.

Chat:

- Mensajes entrantes y salientes.
- Mensajes de sistema.
- Notas internas.
- Adjuntos.
- Estado de entrega: enviado, entregado, leido, fallido.
- Separadores por fecha.
- Indicador de ventana WhatsApp de 24 horas.

Composer:

- Campo de texto.
- Adjuntar archivo.
- Enviar plantilla.
- Respuestas rapidas.
- Sugerencia IA.
- Nota interna.
- Boton enviar.
- Boton transferir.
- Boton cerrar.

Panel de contexto:

- Datos del contacto.
- Validacion de identidad.
- Tickets abiertos.
- Apuestas recientes.
- Premios pendientes.
- Pagos.
- Comprobantes.
- Facturas.
- Historial.
- Auditoria rapida.

Acciones rapidas:

- `Asignarme`.
- `Transferir`.
- `Crear ticket`.
- `Reenviar comprobante`.
- `Consultar saldo`.
- `Consultar apuestas`.
- `Consultar premios`.
- `Escalar a supervisor`.
- `Cerrar conversacion`.

Estados:

- Nueva.
- Abierta.
- Esperando agente.
- Esperando cliente.
- Esperando sistema externo.
- Resuelta.
- Cerrada.

### 7. Mensajeria

Objetivo: gestionar mensajes operativos y envios individuales fuera del inbox.

Componentes:

- Bandeja de mensajes enviados.
- Estados de entrega.
- Busqueda por destinatario.
- Vista de detalle de mensaje.
- Errores de proveedor.
- Reintentos.

Tabla:

- Fecha.
- Destinatario.
- Canal.
- Tipo.
- Plantilla.
- Estado.
- Error.
- Usuario/servicio origen.

Acciones:

- `Enviar mensaje`.
- `Reintentar`.
- `Ver conversacion`.
- `Ver payload tecnico`.

Filtros:

- Estado.
- Canal.
- Tipo.
- Fecha.
- Usuario.
- Error.

### 8. Campanas

Objetivo: crear, programar y medir campanas WhatsApp.

Componentes:

- Listado de campanas.
- Wizard de creacion.
- Selector de audiencia.
- Selector de plantilla.
- Vista previa WhatsApp.
- Programacion.
- Metricas.

Tabla:

- Nombre.
- Estado.
- Plantilla.
- Audiencia.
- Programada para.
- Enviados.
- Entregados.
- Leidos.
- Fallidos.
- Creada por.

Estados:

- Borrador.
- Programada.
- En ejecucion.
- Pausada.
- Completada.
- Fallida.
- Cancelada.

Botones:

- `Nueva campana`.
- `Duplicar`.
- `Programar`.
- `Pausar`.
- `Cancelar`.
- `Ver metricas`.

Filtros:

- Estado.
- Fecha.
- Plantilla.
- Segmento.
- Canal.

### 9. Plantillas

Objetivo: administrar plantillas WhatsApp aprobadas por Meta.

Componentes:

- Tabla de plantillas.
- Editor de cuerpo con variables.
- Vista previa mobile.
- Estado de aprobacion.
- Historial de cambios.

Tabla:

- Nombre.
- Categoria.
- Idioma.
- Estado.
- Variables.
- Ultima sincronizacion.
- Calidad.

Botones:

- `Nueva plantilla`.
- `Enviar a aprobacion`.
- `Sincronizar estado`.
- `Duplicar`.
- `Desactivar`.

Estados:

- Borrador.
- En revision.
- Aprobada.
- Rechazada.
- Pausada.
- Deshabilitada.

### 10. Contactos

Objetivo: consultar y administrar clientes finales.

Componentes:

- Buscador por telefono, documento o nombre.
- Tabla de contactos.
- Perfil de contacto.
- Historial de conversaciones.
- Historial transaccional autorizado.
- Consentimientos.

Tabla:

- Nombre.
- Telefono.
- Documento enmascarado.
- Verificado.
- Ultima interaccion.
- Tickets abiertos.
- Estado.

Acciones:

- `Crear contacto`.
- `Ver perfil`.
- `Abrir conversacion`.
- `Validar identidad`.
- `Agregar etiqueta`.
- `Bloquear contacto`.

Filtros:

- Verificado.
- Segmento.
- Estado.
- Ultima interaccion.
- Tiene tickets abiertos.

### 11. Audiencias

Objetivo: segmentar contactos para campanas y analitica.

Componentes:

- Constructor de segmentos.
- Reglas visuales.
- Conteo estimado.
- Vista previa de contactos.
- Historial de uso en campanas.

Condiciones:

- Estado de contacto.
- Opt-in.
- Ultima interaccion.
- Tiene premios pendientes.
- Tiene tickets abiertos.
- Canal.
- Etiquetas.

Botones:

- `Nueva audiencia`.
- `Guardar segmento`.
- `Actualizar conteo`.
- `Usar en campana`.

### 12. Tickets

Objetivo: gestionar casos formales de atencion.

Vistas:

- Lista.
- Kanban.
- Detalle.

Tabla:

- ID.
- Cliente.
- Categoria.
- Prioridad.
- Estado.
- Agente.
- SLA.
- Creado.
- Ultima actualizacion.

Estados:

- Abierto.
- En progreso.
- Esperando cliente.
- Esperando externo.
- Resuelto.
- Cerrado.
- Cancelado.

Acciones:

- `Crear ticket`.
- `Asignar`.
- `Cambiar prioridad`.
- `Agregar comentario`.
- `Adjuntar evidencia`.
- `Resolver`.
- `Cerrar`.

Filtros:

- Estado.
- Prioridad.
- Categoria.
- Agente.
- SLA vencido.
- Fecha.

### 13. Base De Conocimiento

Objetivo: alimentar respuestas IA y autoservicio.

Componentes:

- Biblioteca de documentos.
- Carga de archivos.
- Estado de indexacion.
- Versiones.
- Prueba de busqueda.
- Articulos frecuentes.

Tabla:

- Documento.
- Tipo.
- Estado.
- Version.
- Fecha de carga.
- Usado por IA.

Botones:

- `Subir documento`.
- `Crear articulo`.
- `Reindexar`.
- `Probar pregunta`.
- `Desactivar`.

Estados:

- Pendiente.
- Indexando.
- Activo.
- Error.
- Archivado.

### 14. Encuestas

Objetivo: medir satisfaccion y calidad.

Componentes:

- Constructor de encuesta.
- Preguntas CSAT/NPS.
- Reglas de envio.
- Resultados.
- Comentarios abiertos.

Botones:

- `Nueva encuesta`.
- `Publicar`.
- `Pausar`.
- `Ver resultados`.

Filtros:

- Fecha.
- Agente.
- Canal.
- Puntuacion.
- Categoria de ticket.

### 15. Agentes

Objetivo: administrar equipo operativo.

Componentes:

- Tabla de agentes.
- Estado en linea.
- Carga actual.
- Conversaciones activas.
- Tickets asignados.
- Metricas individuales.

Tabla:

- Nombre.
- Estado.
- Rol.
- Cola.
- Conversaciones.
- Tickets.
- Tiempo promedio de respuesta.
- CSAT.

Acciones:

- `Crear agente`.
- `Editar`.
- `Asignar cola`.
- `Cambiar rol`.
- `Ver rendimiento`.
- `Desactivar`.

Estados:

- Disponible.
- Ocupado.
- Ausente.
- Desconectado.

### 16. Apuestas Y Juegos

Objetivo: consultar informacion de apuestas y juegos desde sistemas internos.

Componentes:

- Busqueda por cliente.
- Tabla de apuestas.
- Detalle de apuesta.
- Estado y resultado.
- Filtros por juego.

Tabla:

- ID externo.
- Cliente.
- Juego.
- Valor.
- Estado.
- Resultado.
- Fecha.
- Canal.

Acciones:

- `Ver detalle`.
- `Abrir conversacion`.
- `Crear ticket`.
- `Auditar consulta`.

Restriccion UX:

- Datos sensibles visibles solo con permiso.
- Documento y telefono enmascarados si el rol no tiene acceso.

### 17. Comprobantes

Objetivo: consultar y reenviar comprobantes.

Componentes:

- Busqueda por cliente, ID externo o fecha.
- Tabla de comprobantes.
- Vista previa.
- Historial de reenvios.

Tabla:

- ID.
- Cliente.
- Valor.
- Estado.
- Fecha.
- Canal.
- Reenviado.

Botones:

- `Reenviar por WhatsApp`.
- `Descargar`.
- `Crear reclamo`.
- `Ver auditoria`.

Estados:

- Emitido.
- Pendiente.
- Fallido.
- Reenviado.

### 18. Facturacion

Objetivo: gestionar consultas y reenvios de facturas.

Componentes:

- Tabla de facturas.
- Detalle fiscal.
- Estado de facturacion.
- Reenvio.
- Errores del facturador.

Botones:

- `Reenviar factura`.
- `Consultar facturador`.
- `Descargar PDF`.
- `Crear ticket`.

Filtros:

- Estado.
- Fecha.
- Cliente.
- Numero de factura.

### 19. Pagos Y Premios

Objetivo: consultar pagos, premios pendientes y estados.

Componentes:

- Resumen por cliente.
- Tabla de premios.
- Tabla de pagos.
- Estado de proceso.
- Evidencias.

Tabla premios:

- ID premio.
- Cliente.
- Monto.
- Estado.
- Fecha.
- Vencimiento.

Tabla pagos:

- ID pago.
- Cliente.
- Monto.
- Metodo.
- Estado.
- Fecha solicitud.
- Fecha pago.

Acciones:

- `Ver detalle`.
- `Crear reclamo`.
- `Adjuntar evidencia`.
- `Abrir conversacion`.
- `Auditar consulta`.

### 20. Reclamos

Objetivo: gestionar reclamos sensibles, especialmente pagos, premios, facturas y comprobantes.

Componentes:

- Bandeja de reclamos.
- Prioridad.
- Evidencias.
- Timeline.
- Validaciones.
- Resolucion autorizada.

Tabla:

- ID.
- Cliente.
- Tipo.
- Prioridad.
- Estado.
- Responsable.
- SLA.
- Monto asociado.

Estados:

- Nuevo.
- En validacion.
- Esperando tercero.
- Aprobado.
- Rechazado.
- Resuelto.
- Cerrado.

Acciones:

- `Asignar`.
- `Solicitar evidencia`.
- `Escalar`.
- `Aprobar resolucion`.
- `Rechazar`.
- `Cerrar`.

Nota UX:

- Acciones monetarias deben mostrar confirmacion fuerte y motivo obligatorio.

### 21. Reportes

Objetivo: analizar operacion, agentes, IA, campanas y negocio.

Componentes:

- Dashboard de reportes.
- Filtros globales.
- Exportacion.
- Graficos.
- Tablas agregadas.

Reportes:

- Atencion.
- Agentes.
- Tickets.
- Reclamos.
- IA.
- Campanas.
- Integraciones.
- WhatsApp.

Botones:

- `Exportar CSV`.
- `Exportar PDF`.
- `Programar reporte`.
- `Guardar vista`.

Filtros:

- Fecha.
- Canal.
- Agente.
- Cola.
- Categoria.
- Tenant.

### 22. Canales

Objetivo: configurar canales de comunicacion.

Componentes:

- Lista de canales.
- Estado de conexion.
- Configuracion por canal.
- Pruebas de envio.

Tabla:

- Canal.
- Nombre.
- Estado.
- Numero/cuenta.
- Calidad.
- Ultima sincronizacion.

Acciones:

- `Conectar canal`.
- `Editar`.
- `Probar`.
- `Desactivar`.
- `Ver eventos`.

### 23. Integraciones

Objetivo: administrar conexiones con APIs internas y externas.

Componentes:

- Catalogo de integraciones.
- Estado de salud.
- Credenciales.
- Logs.
- Prueba de conectividad.

Tabla:

- Nombre.
- Tipo.
- Estado.
- Latencia.
- Errores recientes.
- Ultima prueba.

Acciones:

- `Nueva integracion`.
- `Editar`.
- `Actualizar credenciales`.
- `Probar conexion`.
- `Ver eventos`.
- `Desactivar`.

Estados:

- Activa.
- Degradada.
- Caida.
- Desactivada.

### 24. Flujos De IA

Objetivo: configurar automatizaciones conversacionales.

Componentes:

- Lista de flujos.
- Constructor visual.
- Nodos.
- Condiciones.
- Acciones.
- Simulador.
- Versiones.

Nodos:

- Detectar intencion.
- Solicitar dato.
- Validar identidad.
- Consultar API.
- Responder.
- Crear ticket.
- Escalar agente.
- Bloquear por politica.

Botones:

- `Nuevo flujo`.
- `Probar`.
- `Publicar`.
- `Duplicar`.
- `Revertir version`.

Estados:

- Borrador.
- Publicado.
- Pausado.
- Error.

### 25. Roles Y Permisos

Objetivo: controlar acceso por modulo, accion y dato sensible.

Componentes:

- Tabla de roles.
- Matriz de permisos.
- Permisos sensibles destacados.
- Usuarios asociados.

Acciones:

- `Crear rol`.
- `Editar permisos`.
- `Duplicar rol`.
- `Asignar usuarios`.
- `Desactivar`.

Permisos sensibles:

- Ver documento completo.
- Consultar saldo.
- Consultar apuestas.
- Consultar pagos.
- Consultar premios.
- Aprobar reclamos.
- Gestionar integraciones.
- Ver auditoria.

### 26. Auditoria

Objetivo: consultar trazabilidad de acciones.

Componentes:

- Tabla de eventos.
- Filtros avanzados.
- Detalle JSON controlado.
- Exportacion.
- Correlation ID.

Tabla:

- Fecha.
- Actor.
- Accion.
- Entidad.
- IP.
- Tenant.
- Resultado.

Filtros:

- Actor.
- Accion.
- Entidad.
- Fecha.
- IP.
- Correlation ID.
- Tipo sensible.

Acciones:

- `Ver detalle`.
- `Exportar`.
- `Copiar correlation ID`.

### 27. Configuracion

Objetivo: administrar parametros generales del tenant.

Secciones:

- Perfil de empresa.
- Horarios de atencion.
- SLA.
- Colas.
- Etiquetas.
- Seguridad.
- Notificaciones.
- Retencion de datos.
- Preferencias IA.
- Facturacion SaaS.

Botones:

- `Guardar cambios`.
- `Restaurar`.
- `Probar configuracion`.

### 28. Experiencia Del Agente

Flujo ideal:

1. El agente inicia sesion y selecciona estado `Disponible`.
2. Ve su cola de conversaciones asignadas y pendientes.
3. Abre una conversacion con contexto completo del cliente.
4. La IA muestra intencion, resumen, riesgo y respuesta sugerida.
5. El agente valida o edita la respuesta.
6. Si necesita informacion, consulta paneles autorizados sin salir del chat.
7. Crea o actualiza ticket desde el mismo panel.
8. Cierra la conversacion con motivo y resolucion.
9. El sistema envia encuesta si aplica.

Elementos clave:

- Atajos de teclado para responder, asignar, transferir y cerrar.
- Respuestas rapidas por categoria.
- Resumen IA de conversacion larga.
- Alertas de SLA.
- Indicador de identidad validada.
- Banner de datos sensibles.
- Timeline compacto del cliente.
- Modo foco para atencion intensiva.

### 29. Estados Visuales Globales

Colores sugeridos:

- Verde: correcto, conectado, resuelto.
- Amarillo: pendiente, advertencia, espera.
- Rojo: critico, SLA vencido, error.
- Azul: informacion, automatizacion, IA.
- Gris: cerrado, inactivo, archivado.

Badges globales:

- `IA`.
- `Humano`.
- `SLA`.
- `Sensible`.
- `Validado`.
- `Sin validar`.
- `Requiere accion`.
- `Error externo`.

### 30. Acciones Criticas Con Confirmacion

Deben requerir confirmacion modal:

- Reenviar comprobante.
- Reenviar factura.
- Consultar saldo si se mostrara dato sensible.
- Aprobar reclamo.
- Cerrar reclamo.
- Cambiar permisos.
- Actualizar credenciales.
- Lanzar campana.
- Eliminar documento de conocimiento.

Cada confirmacion debe pedir:

- Motivo.
- Resumen de impacto.
- Confirmacion explicita.
- Registro de auditoria.

### 31. Componentes Base Del Design System

Componentes:

- AppShell.
- Sidebar.
- Topbar.
- DataTable.
- FilterBar.
- StatusBadge.
- PriorityBadge.
- SlaBadge.
- CustomerCard.
- ConversationList.
- ChatThread.
- MessageBubble.
- Composer.
- ContextPanel.
- Timeline.
- MetricCard.
- EmptyState.
- ConfirmDialog.
- AuditDrawer.
- IntegrationHealthCard.
- AiSuggestionCard.
- SensitiveDataMask.

### 32. Criterios UX De Aceptacion

- Un agente debe responder una conversacion sin cambiar de pantalla.
- Un supervisor debe identificar SLA vencidos desde el dashboard.
- Un administrador debe configurar una plantilla y ver su estado.
- Un agente debe ver claramente si un cliente esta validado.
- Una accion sensible debe mostrar confirmacion y quedar auditada.
- Una campana no debe poder lanzarse sin plantilla aprobada y audiencia valida.
- Un error de integracion debe ser visible y accionable.
- La IA debe mostrar razon de escalamiento o respuesta sugerida.
- El menu debe soportar todos los modulos sin perder legibilidad.
- Las tablas principales deben tener filtros, busqueda, paginacion y exportacion cuando aplique.
