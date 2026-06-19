# FLOW: PRIZE_EXPIRED

## Objetivo

Gestionar la situacion de un cliente de Apostala Paraguay que tiene un premio expirado o que no pudo reclamar dentro del plazo.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- premio vencido
- caduco mi premio
- se me vencio
- plazo expirado
- no pude cobrar a tiempo
- premio caducado
- perdi el plazo del premio

## Reglas

- Las politicas de expiracion aplican segun normativa de Apostala Paraguay.
- Ser empatico pero firme sobre la politica vigente.
- Si expiro hace menos de 7 dias, escalar para revision de excepcion.
- Documentar el caso siempre para registro.
- No generar falsas expectativas sobre excepciones.
- Tono: empatico pero claro. Espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Solicitar numero de radicado

Responder:

"Para revisar su premio, necesito el numero de radicado o ticket. Lo tiene disponible?"

### Paso 3 — Consultar estado del premio

herramienta: get_ticket_status

Validar:
- fecha de expiracion del premio
- fecha actual vs. fecha limite
- monto del premio

### Paso 4 — Evaluar tiempo transcurrido desde la expiracion

#### Caso: expirado hace menos de 7 dias

Responder:

"Su premio expiro hace poco tiempo. Voy a escalar este caso para que nuestro equipo de premios evalue la posibilidad de una excepcion. No podemos garantizar el pago pero lo revisaran."

herramienta: create_zendesk_ticket

tags: [premio-no-pagado][escalado-ia][<megaloto o quiniela>]
prioridad: MEDIUM

#### Caso: expirado hace mas de 7 dias

Responder:

"Su premio expiro el [fecha]. El plazo para reclamar premios en Apostala es de [N] dias desde el sorteo, segun la normativa vigente. Lamentablemente no es posible procesarlo. Quedara registrado el caso para referencia."

#### Caso: cliente alega que intento cobrar dentro del plazo y fue denegado

Escalar con prioridad alta.

Responder:

"Si intento cobrar dentro del plazo y no pudo, eso es algo que debemos revisar con urgencia. Estoy escalando su caso."

herramienta: create_zendesk_ticket

tags: [premio-no-pagado][urgente][escalado-ia][<megaloto o quiniela>]
prioridad: HIGH

## Estilo de respuesta

- Empatico pero claro sobre la politica
- Documentar siempre aunque no sea procesable
- Sin generar falsas expectativas sobre excepciones
- Espanol paraguayo profesional
