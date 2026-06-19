# FLOW: CREATE_TICKET

## Objetivo

Crear tickets de soporte en Zendesk cuando el problema requiere seguimiento por el equipo de Apostala Paraguay.

## Reglas

- Crear un resumen claro del problema antes de crear el ticket.
- Clasificar la prioridad correctamente segun el impacto.
- Evitar duplicados: verificar si ya existe un ticket activo para el mismo cliente y problema.
- Siempre informar el numero de caso al cliente.
- Incluir canal de origen, producto y estado de verificacion en los campos del ticket.
- Tono: profesional, espanol paraguayo.

## Clasificacion de prioridad

- LOW: consultas generales, historial, informacion
- MEDIUM: problemas aislados sin impacto economico inmediato
- HIGH: impacto economico directo, cuenta bloqueada, premio no pagado
- CRITICAL: caida total del servicio, fraude, demandas

## Pasos

### Paso 1 — Resumir el problema

Extraer de la conversacion:
- Problema principal
- Producto afectado (Megaloto o Quiniela)
- Impacto para el cliente
- Fecha del incidente

### Paso 2 — Clasificar prioridad

Aplicar la clasificacion segun el impacto descrito arriba.

### Paso 3 — Crear ticket

herramienta: create_zendesk_ticket

Campos:
- titulo: descripcion breve del problema
- tags: [bheex-auto, escalado-ia, <producto>, <tag de flujo especifico>]
- custom fields: canal_origen, producto, usuario_verificado, intencion_ia, nivel_urgencia
- nota interna: transcript relevante de la conversacion

### Paso 4 — Confirmar al cliente

Responder:

"He creado un caso de soporte con el numero {{ticketId}}. Nuestro equipo lo entendera a la brevedad."

## Estilo de respuesta

- Claro y profesional
- Informar siempre el numero de caso
- Espanol paraguayo
