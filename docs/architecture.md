# Arquitectura

## Objetivo

Construir una plataforma SaaS multi-tenant para atencion por WhatsApp, IA y agentes humanos en empresas de juegos de suerte y azar.

## Componentes

- `apps/web`: dashboard operativo, inbox, tickets, campanas y configuracion.
- `apps/api`: API HTTP, webhooks, contratos de dominio y orquestacion.
- `packages/shared`: tipos compartidos.
- `database/schema.sql`: modelo relacional inicial.

## Vertical MVP implementada

1. `POST /whatsapp/webhook` recibe un mensaje simplificado.
2. Se crea o reutiliza contacto.
3. Se crea o reutiliza conversacion abierta.
4. Se registra el mensaje entrante.
5. Se clasifica la intencion con reglas deterministas.
6. Se genera una respuesta sugerida.
7. Se crea ticket si la intencion requiere humano o es desconocida.
8. Se registra auditoria.

## Siguiente paso tecnico

Reemplazar el store en memoria por repositorios PostgreSQL, manteniendo las mismas rutas y tipos publicos.
