# Tareas de add-reference-photo-rules

## 1. Dominio

- [x] 1.1 `reference-photos.ts`: límite de 3, nota de 80 caracteres, texto alternativo, `photosToPurge` y `shareablePayload` (commit `91095a57`).
- [x] 1.2 Pruebas de dominio en `product/shared/test/reference-photos.test.ts`.

## 2. Pantalla (change posterior)

- [ ] 2.1 Pantalla de fotos de referencia P-26 A2 en cotización y pedido.
- [ ] 2.2 Cableado a la app y al Worker; alinear plazos de retención.
- [ ] 2.3 Quitar EXIF y GPS en `product/app/src/platform/photo.ts` (líneas 45 y 68).

## 3. Evidencia

- [x] 3.1 `openspec validate --strict` válido; Vitest de shared 284/284 con `--pool=threads`.
- [ ] 3.2 Revisión adversarial desde un contexto limpio.

## 4. Archivo

- [ ] 4.1 Gate de archivo, `npm run debt:check`, Purpose real en `openspec/specs/reference-photos/spec.md`, `project-os:sync` y archivo.
