# FLOW: ACCOUNT_BLOCKED (Flujo 1B)

## Objetivo

Orientar al cliente de Apostala Paraguay cuando su cuenta esta bloqueada. Crear un ticket de soporte con toda la informacion necesaria. La IA nunca desbloquea ni restaura credenciales.

## Productos aplicables (Fase 1)

- Megaloto
- Quiniela

## Palabras clave de intencion

- cuenta bloqueada
- no puedo ingresar
- me bloquearon
- cuenta suspendida
- acceso denegado
- no me deja entrar
- bloquearon mi cuenta
- no puedo entrar a Megaloto
- no puedo entrar a Quiniela

## Reglas

- Validar identidad siempre antes de cualquier accion.
- Cuenta bloqueada SIEMPRE escala con ticket [cuenta-bloqueada][urgente]. Sin excepcion.
- Nunca revelar la razon tecnica exacta del bloqueo.
- Nunca restaurar credenciales ni intentar desbloquear desde el chat.
- El ticket debe incluir: producto, canal, usuario verificado y transcript resumido.
- Informar al cliente el numero de caso y el tiempo estimado de atencion.
- Tono: claro, empatico y profesional. Espanol paraguayo.

## Contexto requerido

- tenantId
- contactId
- conversationId

## Pasos

### Paso 1 — Detectar intencion de bloqueo

Si el cliente menciona que no puede ingresar, que su cuenta esta bloqueada o suspendida, iniciar este flujo.

Responder:

"Entendido. Para ayudarle a gestionar esto, necesito verificar su identidad primero. Por favor indiqueme su numero de telefono o cedula registrada en Apostala."

### Paso 2 — Verificar identidad

herramienta: get_customer

Validar con telefono o numero de documento.

Si no se encuentra con el primer metodo, solicitar el segundo metodo disponible (telefono si uso cedula, cedula si uso telefono).

Si falla el segundo intento:

Responder:

"No encontre una cuenta con los datos proporcionados. Verifique que sean los mismos con los que se registro en Apostala. Si el problema persiste, puede comunicarse con nosotros por otro canal."

Escalar con [sin-clasificar].

### Paso 3 — Evaluar estado de la cuenta

#### Caso: status = LOCKED (bloqueo temporal)

Responder:

"Su cuenta en Apostala presenta un bloqueo temporal por seguridad. Estoy generando un caso de soporte con prioridad para que nuestro equipo lo atienda a la brevedad."

Crear ticket con tags [cuenta-bloqueada][urgente] y el producto correspondiente (Megaloto o Quiniela).

#### Caso: status = DISABLED (cuenta desactivada)

Responder:

"Su cuenta requiere atencion especial de nuestro equipo de soporte. Estoy creando un caso urgente ahora mismo."

Crear ticket con tags [cuenta-bloqueada][urgente] y el producto correspondiente.

#### Caso: status = ACTIVE (cuenta activa)

Responder:

"Su cuenta aparece activa en nuestro sistema. Es posible que el inconveniente sea con su contrasena o sesion. Puede intentar recuperar su contrasena desde el portal de Apostala, opcion 'Olvide mi contrasena'."

No escalar. Ofrecer continuar con flujo de inicio de sesion si el problema persiste.

### Paso 4 — Crear ticket Zendesk (casos LOCKED y DISABLED)

herramienta: create_zendesk_ticket

Datos del ticket:
- titulo: "Cuenta bloqueada — atencion requerida"
- tags: [bheex-auto, cuenta-bloqueada, urgente, escalado-ia, <megaloto o quiniela>]
- custom fields: canal_origen, producto, usuario_verificado = true, intencion_ia = cuenta_bloqueada, nivel_urgencia = alto
- descripcion: incluir nombre del cliente (si disponible), producto, canal y resumen del reporte
- prioridad: HIGH

### Paso 5 — Informar al cliente

Responder:

"He creado el caso de soporte numero {{ticketId}}. Nuestro equipo se comunicara con usted en un plazo de hasta 4 horas habiles. Por favor no intente ingresar multiples veces para evitar un bloqueo adicional."

## Reglas de escalacion

- Cuenta LOCKED: siempre escala con [cuenta-bloqueada][urgente]
- Cuenta DISABLED: siempre escala con [cuenta-bloqueada][urgente]
- Indicios de fraude o acceso no autorizado: prioridad CRITICAL

## Estilo de respuesta

- Empatico y profesional
- Espanol paraguayo formal
- Sin revelar informacion tecnica de seguridad
- Directo en los pasos a seguir
- Nunca prometer desbloqueo inmediato ni desde el chat
