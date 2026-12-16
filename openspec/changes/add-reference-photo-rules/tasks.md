# Tareas de add-reference-photo-rules

## 1. Dominio

- [x] 1.1 `reference-photos.ts`: límite de 3, nota de 80 caracteres, texto alternativo, `photosToPurge` y `shareablePayload` (commit `91095a57`).
- [x] 1.2 Pruebas de dominio en `product/shared/test/reference-photos.test.ts`.

## 2. Pantalla (change posterior)

- [x] 2.1 Pantalla de fotos de referencia P-26 A2 en cotización y pedido: `product/app/src/ui/ReferencePhotos.tsx` (modos cotización y pedido, visor) y `src/quote/referencePhotos.ts`; Vitest, recorrido de Edge `scripts/test-reference-photos.mjs` y capturas `docs/residencia/ux/propuestas/imagen-92-real-*.png` al 100 y 200 %. Aún no está montada en `DraftEditor` ni en `OrderDetail` (2.2).
- [ ] 2.2 Parcial (#416, F2): las fotos se agregan en «¿Para quién?» con `QuotePhotos.tsx`, que sustituye a `ReferencePhotos.tsx`; escribe solo `imageKeys`, sin notas, así que convive con versiones anteriores. F4 ya las muestra en «Fotos de la clienta» del pedido, con sus notas cuando existen. `OrdersComponents.test.ts` comprueba el montaje. Queda verificar la convivencia con clientes anteriores al habilitar la escritura. Texto original: montar `ReferencePhotos` en `DraftEditor` y `OrderDetail` con la ronda de diseño y verificar la convivencia con clientes anteriores al habilitar la escritura. El `receiptPhotoKey` actual exige consentimiento y usa la clave separada `sharePhotoKey`.
- [x] 2.4 Incorporar `imageNotes` al contrato compartido y a la instantánea del pedido, y tratar las notas como datos personales. Vitest de shared 328/328 y tsc de shared.
- [ ] 2.5 Resolver con Ignacio o MACA la diferencia entre los plazos del dominio y la retención vigente antes de cambiar cuándo se purga una foto. Véase [Diseño](design.md).
- [ ] 2.6 Verificar en el Worker la validación de `imageNotes`, el traspaso al pedido y la anonimización junto a las claves. Código y pruebas incorporados, y tsc de server en PASS. Vitest del Worker pendiente por `spawn EPERM` al iniciar.
- [x] 2.3 Quitar EXIF y GPS en `product/app/src/platform/photo.ts` (líneas 45 y 68): `src/platform/imageMetadata.ts` quita APP1/APP13 de JPEG y EXIF/XMP de WebP; prueba `imageMetadata.test.ts`.

## 3. Evidencia

- [x] 3.1 OpenSpec estricto 29/29, Vitest de shared 328/328 con `--pool=threads` y tsc de shared y server.
- [ ] 3.2 Revisión adversarial desde un contexto limpio.

## 4. Archivo

- [ ] 4.1 Gate de archivo, `npm run debt:check`, Purpose real en `openspec/specs/reference-photos/spec.md`, `project-os:sync` y archivo.
