# FLOW: RECHARGE_HISTORY

## Objetivo

Mostrar al cliente de Apostala Paraguay el historial de recargas o depositos realizados en Megaloto o Quiniela.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- historial de recargas
- mis recargas
- cuanto he recargado
- movimientos
- depositos anteriores
- historial de depositos
- mis recargas anteriores

## Reglas

- Mostrar unicamente datos del cliente verificado.
- Mostrar maximo las ultimas 10 transacciones.
- Presentar de forma clara: fecha, monto, metodo y estado.
- Si el cliente disputa un cargo, escalar.
- Tono: organizado y claro. Espanol paraguayo.

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Consultar historial

herramienta: get_recent_messages

### Paso 3 — Presentar el historial

Responder:

"Aqui tiene sus ultimas recargas en Apostala:

[fecha] - [monto] - [metodo] - [estado]

Hay algun movimiento que desee revisar en detalle?"

#### Caso: sin recargas registradas

Responder:

"No encontre recargas registradas en los ultimos 90 dias."

#### Caso: cliente disputa un cargo

herramienta: create_zendesk_ticket

tags: [escalado-ia]
priority: LOW
titulo: "Historial de recargas — cargo en disputa"

## Estilo de respuesta

- Organizado y facil de leer
- Sin mostrar datos de otros clientes
- Espanol paraguayo profesional
