# Línea base

- `product/app/src/platform/store.ts`: la web siempre abría con clave; PBKDF2 (600 000) derivaba la llave que cifraba cada registro con AES-GCM (`storage/web-crypto.ts`). Sin clave no había datos: un navegador nuevo pedía crearla.
- `product/app/src/shell/useSession.ts`: fase `frase` al arrancar en web; en el teléfono, `bloqueada` con huella o PIN; un efecto bloqueaba tras `LOCK_AFTER_MS` (5 min) siempre.
- El teléfono guarda en SQLCipher con una llave de SecureStore; el bloqueo solo protege la pantalla.
- Decisiones: D-020 y D-033 en `docs/residencia/03-decisions.md`.
