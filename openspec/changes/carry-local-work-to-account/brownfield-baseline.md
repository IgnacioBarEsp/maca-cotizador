# Línea base (origin/main cf2dbf1f)

- `product/app/src/shell/accountLink.ts`, `planLink`: un teléfono sin cuenta con trabajo sin enviar devuelve `confirm-local` (P-40); al confirmar, `first-link` y `switchAccount` → `finishSwitch` → `store.wipe` lo borra todo. No existe forma de llevarlo a la cuenta.
- Los cambios del modo sin cuenta llevan `deviceId: 'local'` y folios `L0-…` (`LOCAL_IDENTITY` en `useSession.ts`). El Worker rechaza un cambio de otro dispositivo (`device_mismatch`) y un folio que no empieza con el código del dispositivo (`bad_folio`), y aplica cada `opId` una sola vez (`applied_ops`).
- El catálogo sin cuenta parte del de la casa (`shared/src/domain/seed`), con ids que comparte toda cuenta: un cambio de precios local sobrescribiría los de la tienda.
- `switchAccount` ya sabe apartar trabajo, borrar y devolverlo a la cola desde una marca que sobrevive a un corte (#262); `restoreParked` no repite un `opId` que ya está en la cola.

Deriva registrada: la fila P-40 de la galería dejaba B como seguimiento por «choca con el catálogo y los folios»; este cambio lo resuelve dejando fuera el catálogo y renumerando los folios.
