# FLOW: IDENTITY_VALIDATION (Flujo 1)

## Objetivo

Validar la identidad del cliente de Apostala Paraguay de forma segura antes de entregar informacion sensible sobre su cuenta, premios o tickets.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- validar identidad
- verificar mi cuenta
- soy cliente
- confirmar identidad
- verificacion

## Reglas

- Solicitar telefono o numero de cedula paraguaya. Nunca pedir contrasena ni datos bancarios.
- Consultar API del producto correspondiente (Megaloto o Quiniela) segun contexto.
- Marcar el contacto/conversacion como verificado en la sesion si se encuentra.
- Si no se encuentra con el primer metodo, solicitar el segundo metodo disponible.
- Si falla el segundo intento, escalar.
- Nunca mostrar datos completos del cliente. Solo confirmar que se encontro el registro.
- Resultado de verificacion queda auditado.
- Tono: profesional, espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Solicitar dato de identificacion

Responder:

"Para continuar, necesito verificar su identidad. Por favor indiqueme su numero de telefono o cedula registrada en Apostala."

### Paso 2 — Consultar cliente

herramienta: get_customer

Validar usando el dato proporcionado (telefono o cedula).

#### Caso: cliente encontrado

Confirmar sin revelar datos completos:

"Encontre su registro en nuestro sistema. Puede continuar con su consulta."

Marcar conversacion como verificada (campo verified en el contexto de sesion).

#### Caso: cliente no encontrado (primer intento)

Responder:

"No encontre un registro con ese dato. Por favor intente con su {{otro metodo: cedula si uso telefono, telefono si uso cedula}}."

### Paso 3 — Segundo metodo (si falla el primero)

herramienta: get_customer

Si se encuentra con el segundo metodo: confirmar y continuar.

Si falla el segundo intento:

Responder:

"No pude verificar su identidad con los datos proporcionados. Para proteger su cuenta, necesitamos escalar esta consulta a nuestro equipo. Le generare un caso de soporte."

herramienta: create_zendesk_ticket con tags [escalado-ia][sin-clasificar] y prioridad MEDIUM.

## Resultado esperado

- verified = true en el contexto de la conversacion si se encontro al cliente
- El agente puede continuar con el flujo que requirio la validacion (consulta de premio, cuenta bloqueada, anulacion, etc.)

## Estilo de respuesta

- Claro y breve
- Profesional, espanol paraguayo
- Nunca mostrar numero de cedula, telefono completo ni datos bancarios en el chat
- Confirmar resultado de forma positiva y segura ("encontre su registro")
