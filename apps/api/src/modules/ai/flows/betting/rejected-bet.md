# FLOW: REJECTED_BET

## Objetivo

Ayudar al cliente de Apostala Paraguay cuya apuesta fue rechazada por el sistema.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- me rechazaron la apuesta
- apuesta no aceptada
- rechazo de jugada
- no me aceptaron
- no pude apostar
- jugada rechazada

## Reglas

- Identificar la razon del rechazo antes de responder.
- No revelar los limites internos de apuesta exactos.
- Si el cliente tenia saldo suficiente y fue rechazado de todas formas, escalar.
- Tono: directo y profesional. Espanol paraguayo.

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Identificar el juego y tipo de apuesta

Preguntar:

"Que tipo de juego intentaba apostar (Megaloto o Quiniela)? Cual era el monto?"

### Paso 3 — Evaluar razon del rechazo

#### Caso: saldo insuficiente

Responder:

"Su apuesta fue rechazada porque el saldo disponible no era suficiente para cubrir el monto jugado."

#### Caso: sorteo cerrado

Responder:

"Las apuestas para ese sorteo ya no estaban disponibles al momento de su intento. Los cierres se realizan antes del inicio del sorteo."

#### Caso: limite de apuesta alcanzado

Responder:

"Existen limites de apuesta por jugada en Apostala. Intente con un monto menor."

#### Caso: saldo suficiente pero rechazado

Escalar inmediatamente.

herramienta: create_zendesk_ticket

tags: [escalado-ia][incidencia-tecnica][<megaloto o quiniela>]
priority: MEDIUM
titulo: "Apuesta rechazada — revision de causa tecnica"

## Estilo de respuesta

- Directo sobre la razon del rechazo
- Sin revelar parametros internos del sistema
- Orientado a solucion cuando es posible
- Espanol paraguayo profesional
