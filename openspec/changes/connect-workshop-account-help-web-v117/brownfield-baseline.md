# Base de trabajo

Más enumera Mi cuenta («Iniciar sesión o crear cuenta», o el nombre de la cuenta) y Ayuda y recorrido («Recorridos, decisiones y supuestos») sin destino conectado en la web v1.17: `ConnectedQuote117` responde a los dos, y al ícono de cuenta de la cabecera, con el aviso de pendiente. La fila de Personas solo aparece para administradoras.

La cuenta ya funciona en la app nativa. `DeviceScreen` entra, crea cuenta, cambia de cuenta, cierra sesión con el conteo de lo apartado, guarda el trabajo de otra cuenta (P-13), ofrece llevar o borrar lo hecho sin cuenta (P-40 y P-43) y borra la cuenta con contraseña; el servidor impide borrar a la última administradora. Sus textos viven en `accountCopy.ts` y `switchCopy.ts`. La entrada v1.17 de #520 (`ConnectedEntry117`, `submitEntry117`) inicia sesión, pide una cuenta que aprueba una administradora y envía el enlace para recuperar la contraseña. Una solicitud rechazada se olvida a los 30 días.

`HelpScreen` vuelve a mostrar la bienvenida, dice dónde vive lo guardado, revisa que todo guarde bien y escribe «Versión 0.6.2» como texto fijo, que `appVersion.test.ts` compara con `app.json`; #551 lo sube a 0.6.3.

[moreMenu117.ts](../../../product/app/src/ui/moreMenu117.ts), [ConnectedQuote117.tsx](../../../product/app/src/shell/ConnectedQuote117.tsx), [WorkshopHeader117.tsx](../../../product/app/src/ui/WorkshopHeader117.tsx), [DeviceScreen.tsx](../../../product/app/src/ui/DeviceScreen.tsx), [accountCopy.ts](../../../product/app/src/ui/accountCopy.ts), [ConnectedEntry117.tsx](../../../product/app/src/shell/ConnectedEntry117.tsx), [submitEntry117.ts](../../../product/app/src/shell/submitEntry117.ts), [useSession.ts](../../../product/app/src/shell/useSession.ts), [HelpScreen.tsx](../../../product/app/src/ui/HelpScreen.tsx).
