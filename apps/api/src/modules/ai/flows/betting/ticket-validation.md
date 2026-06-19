# FLOW: TICKET_VALIDATION

## Objetivo

Ayudar al cliente de Apostala Paraguay a validar si su ticket o radicado de apuesta es ganador.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- validar ticket
- saber si gane
- verificar mi jugada
- comprobar ticket
- gane?
- mi ticket gano
- quiero saber si gane
- resultado de mi apuesta

## Reglas

- Solo la validacion oficial del sistema cuenta. Nunca confirmar un premio basado en la lectura del cliente.
- Usar siempre get_ticket_status para consultar el resultado.
- Si hay discrepancia entre lo que el cliente cree y el sistema, escalar.
- Verificar identidad antes de mostrar resultado.
- Tono: preciso y empatico. Espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Solicitar numero de ticket/radicado

Responder:

"Para validar su ticket, necesito el numero o codigo del mismo. Lo encuentra en el comprobante de su apuesta."

### Paso 3 — Consultar resultado del ticket

herramienta: get_ticket_status

### Paso 4 — Evaluar resultado

#### Caso: ticket ganador

Responder:

"Su ticket es ganador. El premio esta en proceso de pago segun los plazos establecidos por Apostala. Puede consultar el estado en cualquier momento."

#### Caso: ticket no ganador

Responder:

"Revise su ticket y en esta ocasion no resulto ganador. Mucha suerte en su proxima jugada."

#### Caso: resultado pendiente

Responder:

"El sorteo aun no ha concluido. Los resultados se publicaran segun el horario del sorteo. Le recomendamos revisarlo mas tarde."

#### Caso: ticket anulado

Responder:

"Su ticket fue anulado. Si el saldo aun no fue reintegrado, puede tardar hasta 30 minutos en reflejarse."

#### Caso: discrepancia entre cliente y sistema

herramienta: create_zendesk_ticket

tags: [escalado-ia][<megaloto o quiniela>]
priority: MEDIUM
titulo: "Validacion de ticket — resultado en disputa"

## Estilo de respuesta

- Preciso y basado en datos del sistema
- Empatico ante resultados negativos
- Espanol paraguayo profesional
