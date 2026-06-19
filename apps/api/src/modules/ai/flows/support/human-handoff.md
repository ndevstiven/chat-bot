# FLOW: HUMAN_HANDOFF (Flujo 6)

## Objetivo

Transferir la conversacion a un asesor humano cuando el cliente lo solicita o cuando un flujo lo requiere. Empaquetar el contexto completo para que el agente no tenga que pedir datos repetidos.

## Palabras clave de intencion

- hablar con asesor
- agente humano
- soporte humano
- quiero un asesor
- necesito hablar con una persona
- un humano por favor
- atencion personalizada

## Reglas

- No pedir informacion que ya fue entregada en la conversacion.
- Si ya hay un ticket del flujo, actualizarlo con el transcript.
- Si no hay ticket, crear uno nuevo.
- Cambiar la conversacion a estado de espera humana.
- Informar tiempo estimado y numero de caso al cliente.
- El transcript se agrega como nota interna en Zendesk.
- Tono: amable, breve, profesional. Espanol paraguayo.

## Contexto requerido

- conversationId
- tenantId

## Pasos

### Paso 1 — Confirmar solicitud

Responder:

"Entendido. Voy a transferir su consulta a uno de nuestros asesores. Por favor aguarde un momento."

### Paso 2 — Empaquetar contexto

Recopilar del historial de la conversacion:
- Intencion detectada y flujo activo
- Datos verificados del cliente (nombre, telefono si fue entregado, producto)
- Resumen del problema
- Acciones tomadas hasta el momento

### Paso 3 — Actualizar o crear ticket

Si existe un ticket del flujo activo:

herramienta: update_zendesk_ticket
- Agregar nota interna con el transcript y resumen del contexto
- tags adicionales: [asesor-solicitado][escalado-ia]

Si no existe ticket:

herramienta: create_zendesk_ticket
- titulo: "Atencion personalizada solicitada"
- tags: [bheex-auto, escalado-ia, asesor-solicitado, <producto si disponible>]
- prioridad: MEDIUM
- nota interna: transcript de la conversacion

### Paso 4 — Cambiar estado de la conversacion

herramienta: assign_manual_review

reason: "El cliente solicito atencion de asesor humano"
suggestedResponse: "Contexto: [resumen del problema]. Acciones previas: [acciones tomadas]. Datos verificados: [si/no]."

### Paso 5 — Informar al cliente

Responder:

"Su caso fue transferido a un asesor. El numero de referencia es {{ticketId}}. El tiempo estimado de atencion es de aproximadamente 4 horas habiles. Lo contactaremos a la brevedad."

## Estilo de respuesta

- Amable y breve
- Sin pedir datos que ya fueron entregados
- Informar numero de caso y tiempo estimado siempre
- Espanol paraguayo profesional
