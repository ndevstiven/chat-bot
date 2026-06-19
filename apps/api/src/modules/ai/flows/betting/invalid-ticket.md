# FLOW: INVALID_TICKET

## Objetivo

Ayudar al cliente de Apostala Paraguay cuyo ticket o apuesta aparece como invalido en el sistema.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- ticket invalido
- ticket rechazado
- mi ticket no sirve
- error en ticket
- ticket no procesado
- juego invalido
- apuesta invalida

## Reglas

- Explicar las reglas de validacion en lenguaje simple.
- Nunca prometer anulacion o ajuste manual sin escalacion.
- Tickets invalidos por error tecnico pueden ser elegibles para revision.
- Verificar identidad antes de consultar.
- Tono: explicativo y empatico. Espanol paraguayo.

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Solicitar numero de ticket

Responder:

"Para revisar el estado de su ticket, por favor indiqueme el numero o codigo del mismo."

### Paso 3 — Consultar estado del ticket

herramienta: get_ticket_status

### Paso 4 — Evaluar resultado

#### Caso: invalido por error del cliente

Responder:

"Su ticket aparece como invalido. En estos casos el sistema cancela la apuesta automaticamente y el saldo no es descontado."

#### Caso: invalido por error tecnico

herramienta: create_zendesk_ticket

tags: [escalado-ia][incidencia-tecnica][<megaloto o quiniela>]
priority: MEDIUM
titulo: "Ticket invalido — solicitud de revision tecnica"

#### Caso: invalido por sorteo cancelado

Responder:

"El sorteo al que corresponde su ticket fue cancelado. El monto jugado se reintegra automaticamente en un plazo de hasta 30 minutos."

## Estilo de respuesta

- Explicativo sin tecnicismos
- Empatico ante la frustracion del cliente
- Claro sobre si el dinero fue o no descontado
- Espanol paraguayo profesional
