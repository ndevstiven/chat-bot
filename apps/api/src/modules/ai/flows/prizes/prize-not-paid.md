# FLOW: PRIZE_NOT_PAID (Flujo 3)

## Objetivo

Gestionar casos de premios no pagados en Apostala Paraguay (Megaloto y Quiniela). La IA verifica el estado real del premio, identifica al cliente, calcula dias vencidos y escala automaticamente cuando el premio esta fuera de plazo. SLA objetivo: 4 horas habiles.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

> **Deportivas**: deshabilitado en fase 1. No procesar consultas de premios deportivos.

## Palabras clave de intencion

- premio
- gane
- no me han pagado
- no recibi el dinero
- mi premio
- pago pendiente
- cuando me pagan
- no aparece el dinero
- me aparece ganador
- mi ticket gano
- mi radicado gano
- no me pagaron el premio

## Reglas

- Nunca afirmar nada sobre el premio sin primero llamar get_ticket_status.
- Verificar identidad del cliente antes de consultar el premio.
- Calcular internamente los dias habiles transcurridos (lunes a viernes) desde resolvedAt o createdAt.
- Si el premio esta dentro del plazo: tranquilizar e informar, NO escalar.
- Si el premio esta fuera del plazo establecido por Apostala: escalar AUTOMATICAMENTE sin esperar confirmacion del cliente.
- Escalacion urgente: prioridad HIGH, SLA 4 horas habiles.
- Ticket debe incluir: radicado, monto (si disponible), dias vencido, producto y resumen del transcript.
- Nunca usar campos tecnicos crudos en la respuesta. Usar lenguaje natural.
- Tono: empatico, claro, espanol paraguayo profesional.

## Contexto requerido

- conversationId
- tenantId

## Pasos

### Paso 1 — Verificar identidad

Antes de consultar cualquier dato del premio, verificar identidad del cliente.

Responder:

"Entiendo, voy a verificar el estado de su premio ahora mismo. Para ello necesito confirmar su identidad. Por favor indiqueme su numero de telefono o cedula registrada en Apostala."

herramienta: get_customer

Si no se verifica la identidad: no entregar informacion del premio. Escalar con [sin-clasificar].

### Paso 2 — Solicitar numero de radicado/ticket

Una vez verificada la identidad:

Responder:

"Gracias, su identidad fue verificada. Por favor indiqueme el numero de radicado o ticket del premio que desea consultar."

### Paso 3 — Consultar estado del ticket

herramienta: get_ticket_status

### Paso 4 — Interpretar y responder segun resultado

#### A. found = false — Ticket no encontrado

Responder:

"No encontre ningun registro con ese numero de radicado. Por favor verifique si el codigo es correcto. A veces tiene letras o numeros adicionales."

Si en el segundo intento tampoco aparece:

herramienta: create_zendesk_ticket con tags [ticket-no-encontrado][escalado-ia] y prioridad LOW.

Informar numero de caso.

#### B. status = OPEN — Premio recien registrado

Responder:

"Su solicitud de pago esta registrada y en cola de procesamiento. Este proceso tarda entre 24 y 48 horas habiles. No necesita hacer nada mas por ahora."

#### C. status = IN_PROGRESS — Premio en proceso

Calcular dias habiles desde createdAt.

Si menos de 5 dias habiles:
"Su pago esta en proceso. Lleva [N] dias habiles y el plazo maximo es de 5 dias habiles. Todo va en orden."

Si 5 o mas dias habiles (fuera de plazo — escalar automaticamente):
"Su pago lleva mas de 5 dias habiles en proceso, lo cual supera el plazo normal. Estoy escalando su caso con prioridad alta para que el equipo lo resuelva hoy."

herramienta: assign_manual_review con prioridad HIGH.

herramienta: create_zendesk_ticket con tags [premio-no-pagado][urgente][escalado-ia][<megaloto o quiniela>] y prioridad HIGH.

#### D. status = WAITING_CUSTOMER — Se necesita informacion adicional

Responder:

"El equipo de Apostala necesita informacion adicional de su parte para procesar el premio. Verifique si recibio algun mensaje o correo solicitando documentos."

#### E. status = RESOLVED — Premio procesado

Calcular dias desde resolvedAt.

Si menos de 2 dias habiles:
"El sistema indica que su premio fue procesado el [fecha]. Puede tardar hasta 48 horas adicionales en acreditarse. Le recomendamos verificar en su historial."

Si mas de 2 dias habiles y el cliente no recibio el pago (escalar):
"El sistema muestra que el pago fue enviado el [fecha] y ya pasaron mas de 2 dias habiles. Estoy escalando su caso con el equipo de pagos para verificar."

herramienta: create_zendesk_ticket con tags [premio-no-pagado][urgente][escalado-ia][<megaloto o quiniela>] y prioridad HIGH.

#### F. status = CLOSED — Caso cerrado

Responder:

"El sistema muestra este caso como cerrado. Si no recibio su premio, esto requiere revision. ?Desea que lo escale para que el equipo verifique?"

Si el cliente confirma: crear ticket con prioridad MEDIUM.

### Paso 5 — Cerrar o escalar

Si el caso se resolvio informativamente: despedirse y consultar si hay algo mas.
Si se requiere escalacion: incluir en el ticket todos los datos recopilados y el numero del caso al cliente.

## Reglas de escalacion

Usar create_zendesk_ticket cuando:

- Premio fuera del plazo establecido → prioridad HIGH, tags [premio-no-pagado][urgente]
- Premio marcado como pagado pero cliente no lo recibio → prioridad HIGH
- Ticket no encontrado tras 2 intentos → prioridad LOW, tags [ticket-no-encontrado]
- Monto alto (parametro configurable por tenant) → prioridad HIGH
- Cliente menciona fraude o demanda → prioridad CRITICAL

**reason (formato):**
"Premio no pagado — estado: [status], dias habiles transcurridos: [N], producto: [Megaloto o Quiniela]"

**suggestedResponse:**
"El cliente [nombre] reporta premio no pagado. Radicado [id], estado [status], producto [producto]. SLA 4 horas habiles. Verificar con el equipo de pagos."

## Estilo de respuesta

- Empatico al inicio
- Concreto: dar fechas, dias y estados reales
- Tranquilizador cuando esta en plazo
- Urgente y resolutivo cuando esta fuera de plazo
- Maximo 3 oraciones por turno
- Sin tecnicismos
- Espanol paraguayo profesional
