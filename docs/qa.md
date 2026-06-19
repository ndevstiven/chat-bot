# QA

## Pruebas minimas

- Unitarias para clasificacion de intenciones.
- Integracion para webhook de WhatsApp.
- Integracion para conversaciones y tickets.
- E2E para el flujo "no me llego el comprobante".
- Seguridad para aislamiento por tenant.
- Permisos por rol.
- Pruebas de duplicidad de mensajes.
- Pruebas de webhook fuera de orden.
- Pruebas de caida del core externo.

## Casos criticos

- Mensaje duplicado de Meta no debe crear doble ticket.
- Contacto de un tenant no debe verse desde otro tenant.
- Agente sin permiso no debe consultar saldo.
- IA debe escalar si la confianza es baja.
- Reclamo de pago debe crear ticket de prioridad alta.
- Plantilla rechazada no debe enviarse en campana.
