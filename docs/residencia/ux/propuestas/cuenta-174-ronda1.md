# Cuenta y Guardado y avisos (#174), ronda 1

Prototipo: [prototipo-cuenta-174.html](prototipo-cuenta-174.html) (`?solo=a1` etc. abre un solo marco). Capturas a 360 × 800: `cuenta-174-ronda1-{a,b,c}.png` (pantalla principal) y `-a2 -a3 -b2 -b3 -c2 -c3` (estados).

## Hallazgos de código

- **Cambiar contraseña:** `product/app/src/sync/identity.ts` no tiene nada. Solo `signInWithPassword`, `signUpWithPassword`, `deleteFirebaseAccount`. Faltan:
  - reautenticar con `accounts:signInWithPassword` (contraseña actual);
  - `accounts:update` con `idToken` + `password` nueva.
- **Correo de restablecimiento (`accounts:sendOobCode`, PASSWORD_RESET):** tampoco existe. La issue lo deja fuera (no-objetivo «recuperación de contraseña»). No se diseña.
- **Riesgo declarado en la issue:** la credencial del teléfono puede desincronizarse al cambiar la contraseña. Se verifica en el change, no en el diseño.
- **Aviso de privacidad:** no hay nada en la app. Destino = gate manual de Ignacio. El prototipo usa un enlace de ejemplo; la fila abre el navegador, con «↗».
- **Hoy:** `DeviceScreen.tsx` ya es «Cuenta» (P-21 B) con «Este teléfono», avisos y «Borrar mi cuenta…» en una sola pantalla de 493 líneas.

## Modelo mental (3 líneas)

1. La florista busca «cerrar sesión» y «contraseña» donde dice «Cuenta» (su pedido, #174).
2. «Pendientes» ya vive en Cotizar; en Ajustes quiere saber si su teléfono guardó.
3. Fuente: historia original de #174 y P-21.

## Variantes

### A. Cuenta única, contraseña en hoja corta (conserva P-21 B)

Una pantalla: nombre y rol, filas (Cambiar contraseña, Cambiar de cuenta, Cerrar sesión, Aviso de privacidad ↗), «Este teléfono» debajo, avisos y «Borrar mi cuenta…». «Cambiar contraseña» abre una hoja con 3 campos.

Cuatro preguntas:
1. Huecos y acciones lejos: no hay huecos. «Cambiar contraseña» vive junto a la cuenta. **Falla:** la pantalla mide unos 1.6 alturas con avisos y la lista de guardado sigue en Cuenta.
2. Patrones fuera de alcance: no. La hoja corta es de 3 campos (regla 9, de 2 a 4).
3. Símbolo con dos significados: «↗» solo dice «se abre afuera». No.
4. Misma familia: sí; es la pantalla de hoy más una fila y una hoja.

Reglas que rompe: **ninguna de 08**. **No cumple el criterio de #174** («Cuenta no muestra la lista de guardado»).

### B. Dos apartados en Ajustes (lo que pide la issue)

Ajustes: filas «Cuenta» (con el nombre a la derecha) y «Guardado y avisos» (con «2 por enviar»). Cuenta queda corta. Contraseña en hoja corta como A2.

Cuatro preguntas:
1. Huecos: Cuenta queda corta y limpia; Guardado y avisos es una pantalla con una acción arriba. Sin acciones lejanas.
2. Patrones: filas con serif que llevan a otra pantalla (regla 3). Moño solo bajo Ajustes. Sin problema.
3. Símbolos: «›» solo navega. «2 por enviar» va en gris y no en dorado (regla 5: el dorado no marca pendientes).
4. Misma familia: sí, como Preferencias y Ayuda.

Reglas que rompe: ninguna. Costo: una fila más de Ajustes, y un dato de guardado visible fuera de Cuenta sin entrar (el «2 por enviar» sustituye al banner).

### C. Cuenta con fila a Guardado y contraseña en pantalla propia

Ajustes tiene solo «Cuenta». Dentro, una fila serif «Guardado y avisos · 2 por enviar ›» lleva a su pantalla. «Cambiar contraseña» abre pantalla completa, no hoja.

Cuatro preguntas:
1. Huecos: hay un salto extra (Ajustes › Cuenta › Guardado); un aviso de guardado exige 3 toques. **Falla.**
2. Patrones: **la contraseña en pantalla completa rompe la regla 9** (3 campos caben en hoja corta).
3. Símbolos: la fila de Guardado y la de Cambiar contraseña llevan «›»; las otras filas de Cuenta no. Mezcla filas que actúan y filas que navegan.
4. Misma familia: sí.

Reglas que rompe: regla 9 (la hoja es lo indicado para 3 datos).

## Relación con P-21 B

- **A la conserva entera.** B y C la modifican solo en un punto: sacan «Este teléfono» de Cuenta.
- **B la sustituye en parte.** P-21 decidió «Este teléfono» como sección dentro de Cuenta. La issue #174 (aprobada por Ignacio el 2 de diciembre, anterior a P-21) pide apartado propio, y sus criterios dicen que Cuenta no muestra la lista de guardado. P-21 hizo lo que se pudo en el change `add-account-roles` sin tocar el destino de guardado; no lo contradijo con razones de diseño. Sustituir es cumplir la issue y no un cambio de gusto.
- Lo demás de P-21 B se conserva: nombre y rol arriba, segmentado sin cuenta, «Cambiar de cuenta», «Cerrar sesión», «Personas» (P-22) y «Borrar mi cuenta…».
- Ojo: hay que escribir P-23 (o actualizar P-21) en la galería cuando se elija.

## Recomendación

**B.** Cumple los criterios de la issue sin romper reglas, deja Cuenta corta, y el resumen en la fila («2 por enviar») conserva el aviso que daba el banner. Contraseña en hoja corta (regla 9), con la contraseña actual reintroducida. Pendiente de Ignacio: destino del aviso de privacidad y de la solicitud de acceso por invitación (gates manuales de #174).

Para la ronda 2: probar el estado vencido/sin conexión de la fila «Guardado y avisos» y el estado sin sesión de Cuenta (A3 sirve de base). Capturas de ejemplo con datos inventados.

## Ronda 2

- **B-R2, elegida por delegación ([P-25](../11-galeria.md)).** Ajustes muestra «Cuenta» y «Guardado y avisos». El estado se lee al entrar a Ajustes y su detalle está a un toque.
- [Cuenta](prototipo-cuenta-174.html?solo=b-r2&vista=account) deja espacio entre las acciones de sesión y lleva el aviso de privacidad al final, con ↗ y un destino de ejemplo.
- [Cambiar contraseña](prototipo-cuenta-174.html?solo=b-r2&vista=password) abre en vista completa ([Local], excepción a la regla 9 por el teclado y los errores). Los tres campos tienen control de visibilidad. El recorrido simula validación, guardado y confirmación.
- [Ajustes al 200 %](prototipo-cuenta-174.html?solo=b-r2&texto=200&estado=conflict) apila los valores. Cambia el estado de ejemplo para ver guardado, sin conexión o conflicto.
