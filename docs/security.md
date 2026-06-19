# Seguridad

## Controles obligatorios

- Validar firma de Meta en webhooks.
- Aislar datos por `tenant_id`.
- Cifrar credenciales de integraciones.
- Aplicar RBAC en cada endpoint.
- Usar MFA para administradores.
- Enmascarar documento, saldo, apuestas, pagos y premios segun rol.
- Auditar consultas de datos sensibles.
- Aplicar rate limiting por tenant y por IP.
- No permitir que la IA ejecute pagos, cambios de datos o resoluciones monetarias sin regla explicita.

## Datos sensibles

- Documento del jugador.
- Saldo.
- Historial de apuestas.
- Premios.
- Pagos.
- Evidencias.
- Reclamos.

## Politica IA

La IA puede clasificar, sugerir, consultar datos de baja accion y crear tickets. No debe aprobar pagos, modificar cuentas, resolver reclamos monetarios ni revelar datos sensibles sin validacion de identidad.
