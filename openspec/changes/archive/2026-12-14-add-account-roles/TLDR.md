# TL;DR: cuentas propias con roles y permisos

## Intención
Que las floristas creen su cuenta, entren, cierren sesión, cambien de cuenta y la borren desde la app, y que las administradoras aprueben a quien llega y elijan qué puede cambiar, sin que Ignacio toque Cloudflare o Firebase (pedido del 13 de diciembre de 2026). Ajustes se ordena: «Cuenta», a secas, y Preferencias con «Fechas especiales» dentro (P-21, P-22).

## Límite
Sin correo: el aviso de solicitudes es dentro de la app (texto «1 por aprobar» en la fila «Cuenta»). Sin ocultar botones a colaboradoras todavía: el servidor rechaza lo que no pueden cambiar y la app lo dice. Migración aditiva `0005_accounts.sql`. Sin PR, fusión ni despliegue en este trabajo: lo hace Orquestador; en producción hay que habilitar el registro con correo en Firebase (guía 07).
