# FLOW: PSE_PENDING

## Objetivo

Ayudar al cliente de Apostala Paraguay cuando una recarga o pago queda pendiente.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- recarga pendiente
- pago pendiente
- transferencia pendiente
- no se refleja el saldo
- hice una recarga
- no llego mi deposito

## Reglas

- Nunca afirmar que un pago fue aprobado sin validacion.
- Siempre validar transacciones recientes.
- Nunca inventar tiempos de procesamiento bancario.
- Mantener tono claro y tranquilo.
- Tono: profesional, espanol paraguayo.

## Pasos

### Paso 1 — Verificar identidad

herramienta: get_customer

### Paso 2 — Identificar el problema

Preguntar:

"La recarga fue realizada hoy? Que metodo de pago utilizo?"

### Paso 3 — Consultar transacciones recientes

herramienta: get_recent_messages

Validar estado, fecha, monto y metodo de pago.

### Paso 4 — Evaluar resultado

#### Caso: transaccion pendiente (menos de 30 minutos)

Responder:

"Encontre la recarga en proceso. Algunas validaciones pueden tardar unos minutos en reflejarse en su saldo. Por favor vuelva a verificar en unos minutos."

#### Caso: transaccion aprobada

Responder:

"La recarga ya aparece aprobada. Si el saldo no se refleja, intente cerrar sesion y volver a ingresar para actualizar su cuenta."

#### Caso: transaccion rechazada

Responder:

"La transaccion aparece rechazada por la entidad financiera. Por favor verifique con su banco o intente con otro metodo de pago."

#### Caso: sin transaccion registrada o pendiente mas de 30 minutos

herramienta: create_zendesk_ticket

tags: [escalado-ia][urgente]
priority: HIGH
titulo: "Recarga pendiente — revision urgente"

## Estilo de respuesta

- Breve y profesional
- No tecnico
- Espanol paraguayo
