# Tareas de add-reference-photo-rules

## 1. Dominio

- [x] 1.1 `reference-photos.ts`: límite de 3, nota de 80 caracteres, texto alternativo, `photosToPurge` y `shareablePayload` (commit `91095a57`).
- [x] 1.2 Pruebas de dominio en `product/shared/test/reference-photos.test.ts`.

## 2. Pantalla (change posterior)

- [x] 2.1 Pantalla de fotos de referencia P-26 A2 en cotización y pedido: `product/app/src/ui/ReferencePhotos.tsx` (modos cotización y pedido, visor) y `src/quote/referencePhotos.ts`; Vitest, recorrido de Edge `scripts/test-reference-photos.mjs` y capturas `docs/residencia/ux/propuestas/imagen-92-real-*.png` al 100 y 200 %. Aún no está montada en `DraftEditor` ni en `OrderDetail` (2.2).
- [ ] 2.2 Cableado a la app y al Worker: montar `ReferencePhotos` en `DraftEditor` y `OrderDetail`, guardar las notas (hoy `imageKeys` solo guarda claves) y alinear plazos de retención. Revisar `receiptPhotoKey` (`src/order/receipt.ts`), que con consentimiento toma una clave de `imageKeys` del pedido.
- [x] 2.3 Quitar EXIF y GPS en `product/app/src/platform/photo.ts` (líneas 45 y 68): `src/platform/imageMetadata.ts` quita APP1/APP13 de JPEG y EXIF/XMP de WebP; prueba `imageMetadata.test.ts`.

## 3. Evidencia

- [x] 3.1 `openspec validate --strict` válido; Vitest de shared 284/284 con `--pool=threads`.
- [ ] 3.2 Revisión adversarial desde un contexto limpio.

## 4. Archivo

- [ ] 4.1 Gate de archivo, `npm run debt:check`, Purpose real en `openspec/specs/reference-photos/spec.md`, `project-os:sync` y archivo.
