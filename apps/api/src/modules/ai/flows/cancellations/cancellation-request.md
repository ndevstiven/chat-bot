# FLOW: CANCELLATION_REQUEST (Flujo 5)

## Objetivo

Recibir solicitudes de anulacion de apuestas en Apostala Paraguay (Megaloto / Quiniela), recopilar los datos necesarios para Kodexa y crear el ticket estructurado sin prometer aprobacion.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- quiero anular
- solicitar anulacion
- anular apuesta
- cancelar apuesta
- anular ticket
- anulacion

## Reglas

- Verificar identidad SIEMPRE antes de continuar.
- Recopilar TODOS los campos requeridos por Kodexa antes de crear el ticket.
- Si faltan campos, solicitar los faltantes. No escalar con datos incompletos.
- No prometer que la anulacion sera aprobada.
- Crear ticket con tags [anulacion][kodexa] y objeto estructurado para Kodexa.
- Informar al cliente el numero de caso y el tiempo estimado.
- Tono: profesional, espanol paraguayo.

## Campos requeridos (Kodexa)

- numero de ticket/radicado
- fecha del ticket (cuando fue realizada la apuesta)
- monto de la apuesta
- producto (Megaloto o Quiniela)
- motivo de la anulacion (opcional pero util)

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

Si no se verifica: no continuar. Escalar con [sin-clasificar].

### Paso 2 — Recopilar datos del ticket a anular

Responder:

"Para procesar su solicitud de anulacion necesito los siguientes datos: numero de ticket o radicado, fecha de la apuesta, monto jugado y el producto (Megaloto o Quiniela)."

Si faltan campos: solicitarlos uno por uno hasta completar todos los requeridos.

### Paso 3 — Verificar si el ticket existe y es anulable

herramienta: get_ticket_status

Si el ticket no existe:

Responder:

"No encontre ese ticket en el sistema. Por favor verifique el numero de radicado e intentelo nuevamente."

Si el ticket existe pero ya fue procesado o esta cerrado:

Responder:

"El ticket consultado ya fue procesado y no es posible anularlo. Si considera que es un error, puedo escalar su caso para revision."

### Paso 4 — Crear objeto estructurado para Kodexa y ticket Zendesk

Una vez que todos los datos estan completos y el ticket es anulable:

herramienta: create_zendesk_ticket

Datos del ticket:
- titulo: "Solicitud de anulacion — Apostala Paraguay"
- tags: [bheex-auto, anulacion, kodexa, escalado-ia, <megaloto o quiniela>]
- custom fields: canal_origen, producto, usuario_verificado = true, intencion_ia = anulacion, nivel_urgencia = medio
- descripcion estructurada (formato Kodexa):
  - radicado: [numero]
  - fecha_apuesta: [fecha]
  - monto: [monto]
  - producto: [Megaloto o Quiniela]
  - motivo: [motivo si disponible]
  - cliente_verificado: true
  - canal: [canal de origen]
  - contacto: [nombre del cliente]
- prioridad: MEDIUM

### Paso 5 — Informar al cliente

Responder:

"Su solicitud de anulacion fue registrada con el numero de caso {{ticketId}}. El equipo de Apostala revisara su solicitud y le notificara el resultado. Tenga en cuenta que la recepcion de la solicitud no garantiza la aprobacion de la anulacion."

## Estilo de respuesta

- Claro y profesional
- No prometer aprobacion
- Informar numero de caso siempre
- Espanol paraguayo formal
