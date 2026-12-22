# Línea base de #174

Estado de `main` en `35896af` (con #308 y #307) y de `feat/cambiar-contrasena-identidad` en `6c4be79`.

| Pieza | Comportamiento de antes | Dónde |
|---|---|---|
| Fila de Ajustes | «Cuenta» con el estado de guardado como detalle | `settingsRows.ts` |
| Aviso arriba de Ajustes | Banner «Hay un aviso en «Cuenta».» con «Abrir Cuenta» | `AjustesScreen.tsx` |
| Pantalla «Cuenta» | Cuenta, «Este teléfono», lo perdido, avisos y conflictos juntos | `DeviceScreen.tsx` |
| Cambiar contraseña | `changePassword()` con pruebas, sin pantalla | `identity.ts` |
| Aviso de privacidad | No existe en la app | — |
| Diseño | B-R2 elegido por delegación (P-25), solo prototipo | `prototipo-cuenta-174.html` |

Sin datos reales: solo correos y contraseñas ficticias en pruebas y fixture (D-031).
