# Base

En 5d049536 los recorridos de cambio de cuenta y retención aún buscan la pestaña Ajustes. Hoy la abre con un botón y Guardado es otra ruta. El ensayo de #445 dejó 36 fallos y 2 cancelaciones.

product/app/scripts/test-account-switch.mjs

product/app/scripts/test-device-retention.mjs

product/app/src/nav/routes.ts

docs/residencia/evidence/E-445-continuidad.md

`product/app/src/ui/SavedScreen.tsx` y `SettingsPage.tsx`. En 320 px al 200 % se corta Guardado y desbordan folio e importe. A 360 px al 100 % las acciones quedan al mismo nivel.

En product/app/src/ui/system/BottomSheet.tsx la pregunta rotula el panel, pero el Modal web crea el diálogo en su contenedor exterior.
