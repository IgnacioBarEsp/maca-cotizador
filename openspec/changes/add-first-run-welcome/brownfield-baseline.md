# Línea base

- `product/app/src/shell/Root.tsx`: `Gate` mostraba las pestañas en cuanto el almacén abría. Sin cuenta, la primera pantalla era Cotizar. La bienvenida existía solo para la clave (P-30) y para «MACA se bloqueó».
- La cuenta se vinculaba solo en Ajustes › Cuenta (`ui/DeviceScreen.tsx`), sin rescate de contraseña: el único camino era que una administradora la cambiara.
- F-13 en `flows/registry.ts` tenía un paso: «Agregar mis ramos» desde Cotizar.
