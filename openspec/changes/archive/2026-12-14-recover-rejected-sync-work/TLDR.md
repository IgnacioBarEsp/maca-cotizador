# TL;DR: lo rechazado al sincronizar se ve y se recupera

## Intención
Que nada de lo que la florista capturó se pierda en silencio al sincronizar ([#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262)). Parte A ([E-064](../../../../docs/residencia/evidence/E-064-rejected-notices-262a.md)): un pedido o pago rechazado avisa con su folio, importe, fecha y forma de pago; lo perdido al restaurar el servidor se lista con lo necesario para recapturarlo; la aceptación tras «No la mandé» vale solo con la versión aceptada. Parte B ([E-070](../../../../docs/residencia/evidence/E-070-account-switch-262b.md)): entrar con otra cuenta aparta lo no enviado antes de borrar, y un corte a medias se retoma al abrir.

## Límite
No cambia el esquema del servidor ni agrega dependencias. La base web sube a la versión 2 (tabla `aside`). El servidor solo agrega `revoked: 'account'` a `device_revoked` (D-054). Los recorridos en Edge, en el S21 y con lector de pantalla quedan pendientes: la nube no tiene navegador. Sin PR, fusión ni despliegue en este trabajo: lo hace Orquestador.
