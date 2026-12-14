# Línea base

- `Root.tsx` (P-36): `Gate` centra todo en 720 px y `BottomNav` vive al pie de esa columna en cualquier ancho.
- `kit.tsx`, `ConfirmWindow`: la altura usaba `screen.fontScale`, que en la web vale 1; sin tope ni desplazamiento.
- Deriva: el escenario de `polish-batch-one` (sin archivar) decía que las pestañas miden 720 px a 1280. Este change lo modifica; se archiva `polish-batch-one` primero.
- `deviceSwitch.test.ts` fijaba la fórmula con `screen.fontScale`; pasa a `scale` (P-42, #381).
