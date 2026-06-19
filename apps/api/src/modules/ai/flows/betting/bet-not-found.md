# FLOW: BET_NOT_FOUND

## Objetivo

Ayudar al cliente de Apostala Paraguay que realizo una apuesta pero no la encuentra en su historial.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- no aparece mi apuesta
- apuesta no registrada
- no veo mi jugada
- jugue y no aparece
- mi apuesta no esta
- no encuentro mi ticket

## Reglas

- Nunca confirmar ni negar la existencia de una apuesta sin consultarlo en el sistema.
- Preguntar siempre por fecha aproximada y tipo de juego antes de buscar.
- Si se desconto dinero pero no hay registro de apuesta, escalar con alta prioridad.
- Verificar identidad antes de buscar.
- Tono: directo y empatico. Espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Recopilar informacion de la apuesta

Preguntar:

"Para buscar su apuesta, necesito algunos datos: Aproximadamente cuando la realizo? Que tipo de juego fue (Megaloto o Quiniela)? Recuerda el monto jugado?"

### Paso 3 — Consultar mensajes recientes y contexto

herramienta: get_recent_messages

### Paso 4 — Evaluar resultado

#### Caso: apuesta encontrada en el sistema

Responder:

"Encontre su apuesta. Si ve algo diferente a lo que esperaba, cuanteme mas detalles."

#### Caso: apuesta no encontrada sin cargo al saldo

Responder:

"No encontre registro de esa apuesta y tampoco hay cargo en su cuenta. Es posible que la transaccion no se haya completado. Puede intentar realizar la apuesta nuevamente."

#### Caso: dinero descontado sin registro de apuesta

Escalar inmediatamente.

herramienta: create_zendesk_ticket

tags: [escalado-ia][urgente][<megaloto o quiniela>]
priority: HIGH
titulo: "Apuesta no encontrada — posible cargo sin registro"

## Estilo de respuesta

- Directo y empatico
- Pedir informacion precisa antes de buscar
- Claro sobre los pasos de escalacion
- Espanol paraguayo profesional
