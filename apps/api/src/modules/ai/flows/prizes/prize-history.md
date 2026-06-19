# FLOW: PRIZE_HISTORY

## Objetivo

Mostrar al cliente de Apostala Paraguay el historial de premios y ganancias en Megaloto o Quiniela.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- historial de premios
- mis ganancias
- cuanto gane
- premios anteriores
- mis cobros
- premios pagados
- que premios tuve

## Reglas

- Mostrar unicamente datos del cliente verificado.
- No mostrar premios no pagados como pagados.
- Ser claro sobre el estado de cada premio (pagado, pendiente, expirado).
- Si hay un premio marcado como pagado que el cliente dice no haber recibido, activar Flujo 3.
- Tono: organizado y claro. Espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Consultar historial

herramienta: get_recent_messages

Consultar premios con fecha, radicado, monto y estado (pagado, pendiente, expirado).

### Paso 3 — Presentar el historial

Responder con formato claro:

"Aqui tiene su historial de premios en Apostala:

[radicado] - [fecha] - [monto] - [estado]

Desea ver detalles de alguno en particular?"

#### Caso: sin premios registrados

Responder:

"No encontre premios registrados en los ultimos 90 dias. Si cree que falta alguno, cuanteme mas detalles."

#### Caso: premio marcado como pagado que el cliente no recibio

Activar Flujo 3 (premio no pagado urgente).

#### Caso: premio pendiente

Redirigir al Flujo 2 (consulta de ticket/premio).

## Estilo de respuesta

- Organizado y facil de leer
- Sin mostrar datos de otros clientes
- Espanol paraguayo profesional
