# Línea base

En `main` no hay reglas compartidas de la imagen de referencia. `product/app/src/platform/photo.ts` comprime las imágenes (a 400 KB como máximo) y `product/server/src/retention.ts` purga imágenes en el Worker con sus propios plazos. `quote.ts` aporta `addDays`, `localDate`, `isExpired` y `QuoteStatus`. D-022 dice que la imagen es de uso interno y que no se incluye en lo compartido salvo que la usuaria lo elija.

La rama trae el commit `91095a57`: `product/shared/src/domain/reference-photos.ts`, su export en `index.ts` y `product/shared/test/reference-photos.test.ts`. La pantalla, el cableado a la app y al Worker, y la limpieza de EXIF y GPS no existen.
