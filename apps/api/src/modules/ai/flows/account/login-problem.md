# FLOW: LOGIN_PROBLEM

## Objetivo

Ayudar al cliente de Apostala Paraguay que no puede iniciar sesion por contrasena olvidada, errores de sesion o problemas de autenticacion.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- no puedo iniciar sesion
- olvide contrasena
- error de login
- no recuerdo mi clave
- contrasena incorrecta
- no me deja entrar
- problemas para acceder
- sesion expirada

## Reglas

- Nunca restablecer la contrasena directamente en el chat.
- Confirmar identidad antes de dar instrucciones de recuperacion.
- Si hay actividad sospechosa en la cuenta, escalar inmediatamente.
- Guiar siempre por el proceso de recuperacion de autoservicio del portal Apostala.
- Tono: profesional, espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Identificar el metodo de acceso

Preguntar:

"Para ayudarle, necesito verificar su identidad. Por favor indiqueme su numero de telefono o cedula registrada en Apostala."

### Paso 2 — Confirmar datos de la cuenta

herramienta: get_customer

Validar:
- estado de la cuenta
- metodo de registro

### Paso 3 — Evaluar el problema

#### Caso: contrasena olvidada

Responder:

"Para restablecer su contrasena, ingrese al portal de Apostala, seleccione 'Olvide mi contrasena' e ingrese su correo o telefono registrado. Recibira un enlace para crear una nueva clave."

#### Caso: cuenta activa sin problemas aparentes

Responder:

"Su cuenta aparece activa. Intente limpiar el cache del navegador o la aplicacion y volver a intentar. Si el problema persiste, por favor detalleme que mensaje de error aparece."

#### Caso: cuenta bloqueada por intentos fallidos

Redirigir al flujo de cuenta bloqueada (Flujo 1B).

### Paso 4 — Escalacion

Si hay actividad sospechosa o el cliente no puede recuperar acceso con los metodos disponibles:

herramienta: create_zendesk_ticket

## Reglas de escalacion

priority: MEDIUM
title: "Problema de inicio de sesion — requiere asistencia"
tags: [bheex-auto, escalado-ia, <megaloto o quiniela>]

## Estilo de respuesta

- Tranquilizador y guiado paso a paso
- Profesional, espanol paraguayo
- Sin revelar datos de la cuenta en el chat
- Sin referencias a Colombia ni servicios no disponibles
