

# FLOW: ACCOUNT_BLOCKED

## Objective

Ayudar cuando una cuenta aparece bloqueada.

## Intent Keywords

- cuenta bloqueada
- no puedo entrar
- acceso bloqueado
- usuario bloqueado

## Rules

- Validar identidad antes de acciones sensibles.
- Nunca desbloquear sin autorización.
- Escalar si hay riesgo de seguridad.

## Steps

### Step 1 — Identificar usuario

Solicitar:

- teléfono
- correo
- documento parcial

## Step 2 — Consultar estado

tool: get_account_status

## Step 3 — Evaluar

### Caso: LOCKED

Responder:

"La cuenta presenta un bloqueo temporal."

### Caso: DISABLED

Responder:

"La cuenta se encuentra deshabilitada."

### Caso: ACTIVE

Responder:

"La cuenta aparece activa actualmente."

## Step 4 — Escalar

tool: create_ticket

priority: HIGH

## Response Style

- seguro
- profesional
- claro

