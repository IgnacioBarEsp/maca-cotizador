# E-068 — Esqueleto de carga en la landing y en la app, L-03 y P-14

El 11 de diciembre de 2026 se propuso el [cambio `add-skeleton-loading`](../../../openspec/changes/add-skeleton-loading/design.md)
en la rama `nube/skeleton-loading`, desde `main` `34edca9` (la landing publicada). Lo hizo un agente en la nube, sin
navegador ni teléfono; queda como prototipo hasta las capturas, la crítica externa y el issue.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Tipos de la app | PASS | `npx tsc --noEmit` en `product/app`, salida 0. |
| Pruebas de la app | PASS | `npm test`: vitest 62 archivos y 711 pruebas, más 9 de 9 en `node --test`. `skeletonState.test.ts` agrega 8: los 300 ms, la foto gana, sin pulso con menos movimiento, bloque oculto al lector, color sólido, contrato de `Photo` y de quienes la llaman, y que no se usa en guardar ni en sincronizar. |
| Estados de Redes | PASS | Prueba con jsdom fuera del repositorio sobre el bloque de `landings.js`, con plazos acortados: 12 de 12. Origen ajeno ignorado, `MEASURE` del iframe propio pasa a lista, Facebook al cargar, error al vencer el plazo con el enlace visible, `aria-busy` hasta la última, un solo anuncio «Mostrando 3 publicaciones.», respuesta tardía gana, lista no vuelve a error, falla de `embed.js` solo en Instagram. |
| Paquete de la landing | PASS con las mismas fallas que `main` | `node landing/qa-paquete.mjs landing`: pasan 404, CSP, Search Console y conteos (20 ramos, 17 textos sin JavaScript). Fallan referencias, archivos internos e imagen para compartir igual que en `main`, porque las fotos no están en Git. |
| Sintaxis | PASS | `node --check` en `app.js` y `landings.js`. |
| OpenSpec | PASS | `npm run openspec:validate`: 20 de 20. |
| Capturas a 360 × 800, lector de pantalla y medición en teléfono | SKIP | Sin navegador ni teléfono desde la nube. |

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-03 B y P-14 B ([galería](../ux/11-galeria.md#pantallas)). |
| Huecos y distancia | El esqueleto ocupa el lugar exacto de lo que viene: publicación con foto 4:5 (Facebook, 350 × 585), tarjeta del catálogo, marco de la foto. No agrega márgenes. |
| Alcance de los patrones | Un patrón nuevo, el bloque de esqueleto, solo mientras se espera. No se usa al guardar ni al sincronizar. |
| Símbolos | Ninguno nuevo. El error usa texto y un enlace subrayado de 48 px de alto. |
| Familia | Color de la tinta de cada atmósfera a baja opacidad en la landing; `color.skeleton` sólido, cercano al marco de la foto, en la app. |

## Revisión adversarial

Pendiente. Falta una revisión en contexto limpio del código y del diseño.

## Pendientes

- Capturas de L-03 (cargando, lista, error) y P-14, y medir en un teléfono cuánto tarda una foto.
- Crítica externa (Gemini, Codex o kimi).
- Abrir el issue y completar `readiness.json`.
- La altura de Instagram cambia según la publicación; puede quedar un salto pequeño al llegar.
- El arranque de la app («Abriendo MACA…») sigue igual, por decisión.

## Rollback

Revertir los commits de la rama. La landing vuelve con republicar el paquete anterior; la app no guarda datos nuevos.
