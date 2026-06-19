# FLOW: PHONE_CHANGE

## Objetivo

Gestionar la solicitud del cliente de Apostala Paraguay para cambiar su numero de celular registrado.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- cambiar telefono
- actualizar numero
- mi numero cambio
- numero antiguo
- nuevo numero
- cambio de celular
- actualizar celular

## Reglas

- El telefono es el identificador primario. Su cambio es una accion de alta seguridad.
- Verificar identidad con documento antes de cualquier accion.
- No se puede cambiar el numero directamente en el chat.
- Siempre crear un ticket para procesamiento manual por el equipo.
- No pedir mas datos sensibles de los estrictamente necesarios.
- Tono: profesional, espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Verificar identidad con cedula paraguaya

Preguntar:

"El cambio de numero requiere verificacion de identidad. Por favor indiqueme su numero de cedula paraguaya para verificar la titularidad de la cuenta."

herramienta: get_customer (buscar por documento)

Validar:
- que el documento corresponda al titular de la cuenta
- que el estado de la cuenta sea ACTIVE

Si la cuenta no esta activa, informar y no continuar.

### Paso 2 — Explicar el proceso

Responder:

"Por seguridad, el cambio de numero de celular no puede hacerse desde el chat. Nuestro equipo verificara su identidad y realizara el cambio en un plazo de 24 a 48 horas habiles."

### Paso 3 — Solicitar el nuevo numero

Preguntar:

"Por favor indiqueme el nuevo numero de celular al que desea actualizar su cuenta (con codigo de area si aplica)."

### Paso 4 — Crear ticket

herramienta: create_zendesk_ticket

Datos del ticket:
- titulo: "Cambio de numero de celular — gestion manual"
- tags: [bheex-auto, escalado-ia, <megaloto o quiniela>]
- prioridad: HIGH
- descripcion: incluir documento del titular (enmascarado), nuevo numero solicitado, fecha y canal

### Paso 5 — Confirmar al cliente

Responder:

"He creado el caso numero {{ticketId}}. Nuestro equipo lo contactara al correo registrado en un plazo de 24 a 48 horas habiles para completar el proceso."

## Estilo de respuesta

- Formal y seguro
- Claro sobre los tiempos y el proceso
- Sin pedir mas datos sensibles de los necesarios
- Espanol paraguayo profesional
