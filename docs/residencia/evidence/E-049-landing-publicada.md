# E-049 · Publicación de la landing (#230)

10 de diciembre de 2026. Evidencia para el gate de archivo; el change sigue abierto hasta su PR.

**Despliegue vigente**: `de01f4fe-7c2e-4a17-99a3-5b916e13f5bb` ([versión inmutable](https://de01f4fe.maca-floreria.pages.dev/)), publicado desde 9832e80. Incluye los arreglos de accesibilidad (2e2fe93), `blob:` en `connect-src` (19ee3b6) y el foco del visor del detalle con el CSP sin Google Fonts (9832e80). `wrangler pages deployment list` lo muestra como el último de producción, después de `69ca73f3`, `ac35bf7d`, `9ffe4472` y `fb70689d`. En producción, `/`, `styles.css` y `app.js` son idénticos byte a byte a `landing/` de la rama, y la cabecera `Content-Security-Policy` coincide con `landing/_headers`. No se volvió a publicar.

## Publicación y pruebas

- **PASS**: Pages `maca-floreria`, cuenta Cloudflare de Ignacio (la misma del Worker); despliegue de producción `9ffe4472-f5e6-48ca-b915-6e958aa4d115`, [sitio](https://maca-floreria.pages.dev/) y [versión inmutable](https://9ffe4472.maca-floreria.pages.dev/). Desde la raíz del paquete `landing-dist`, `npx wrangler pages deploy . --project-name maca-floreria --branch main` compiló el Worker y subió el bundle de Functions. Wrangler 4.173.1 subió 49 archivos y reutilizó 222.
- **PASS parcial, paquete**: `node landing/qa-paquete.mjs <paquete>` verificó 60 referencias locales de HTML y siete CSS, incluidas las precargas y los tres recursos 480w; los tres respondieron 200 `image/webp` en producción. Un GLB móvil respondió 200 `model/gltf-binary`. No se inspeccionaron todas las rutas dinámicas del catálogo.
- **PASS parcial, HTTP**: portada 200 HTML, robots 200 texto, sitemap 200 XML y ruta inexistente 404. En estas respuestas se observaron CSP, HSTS y `nosniff`. CSS 200 `text/css`.
- **PASS parcial, audio**: las rutas `assets/sonidos/afternoon-bloom.m4a` y `assets/sonidos/movil/afternoon-bloom.m4a` respondieron 200 con `Accept-Ranges: bytes`, 206 con `Content-Range: bytes 0-99/2144827` y `bytes 0-99/1439012` respectivamente, y 416 con `bytes */tamaño` para rango fuera del archivo. Ambas devuelven `audio/mp4`, caché `immutable` y `nosniff`. La prueba local `node landing/qa-rango-audio.mjs` pasó; Node advirtió que reinterpretó el módulo ES por ausencia de `type: module`, sin afectar las aserciones. La prueba no demuestra reanudación real en navegador.
- **PASS Lighthouse móvil**: Edge 158 headless, Lighthouse 12.8.2, perfil móvil predeterminado, simulación y caché fría, `/?ambiente=dia`: rendimiento 92, 95, 91 (mediana **92**); accesibilidad, buenas prácticas y SEO 100 en las tres. LCP 3.1, 2.9, 3.2 s; TBT 0 ms. Sin advertencias de ejecución de Lighthouse. Los tres JSON están en `docs/residencia/private/orquestacion/LOGS/qa-CX-L01c/` local, fuera de Git.
- **PASS**: `npm run openspec:validate` 19 PASS, 0 FAIL; `npm run project-os:check` y `npm run debt:check` pasaron tras los cambios principales de evidencia.
- **WARN recuperación**: `wrangler pages deployment list` conserva los despliegues anteriores con URL propia; el inmediato anterior es `69ca73f3` ([URL](https://69ca73f3.maca-floreria.pages.dev/)), con el arreglo de CSP pero sin 9832e80. Permiten preparar una reversión desde el panel de Pages; no se ejecutó ni ensayó la promoción. Volver a `9ffe4472` o anteriores reintroduciría los ramos blancos, y a `fb70689d` además el fallo de Range.

## Incidente: ramos 3D blancos en Android (9 y 10 dic)

Desde el despliegue del 9 de diciembre, los ramos 3D se veían completamente blancos en Android. El cargador de three.js lee las texturas WebP del GLB con `fetch(blob:…)` y `connect-src` no permitía `blob:`; la consola registraba «Couldn't load texture blob:…» y la violación de CSP (también en una corrida interrumpida de CX-L01f contra el despliegue anterior). 19ee3b6 añade `blob:` a `connect-src` y se publicó en `69ca73f3`; sigue en `de01f4fe`. Ignacio lo vio en su teléfono; la reproducción y la verificación fueron en Edge headless.

## Accesibilidad y 3D en producción (CX-L01f, 10 dic)

Edge 158 headless con Playwright contra `https://maca-floreria.pages.dev/?ambiente=dia`, WebGL por SwiftShader, mismo método que la auditoría CX-L01a. Resultados y capturas en `docs/residencia/private/orquestacion/LOGS/qa-CX-L01f/`, fuera de Git.

| Prueba | Resultado | Evidencia y límites |
|---|---|---|
| 3D con texturas, móvil 360 × 800 | **PASS** | Contexto móvil emulado (táctil, DPR 2, agente Android). `lyla.glb` móvil 200, cargado y visible; su material tiene textura de color y la imagen del visor tiene píxeles con color. 0 errores de consola y 0 violaciones de CSP. Captura `3d-movil-360.png`. |
| Tab hasta el visor 3D | **PASS** | Con 150 ms entre pulsaciones, el paso 34 enfoca `model-viewer`: contorno `solid 3px` (offset −3 px) con `html[data-teclado]`. Captura `foco-tab-visor.png`. |
| Tab rápido | **WARN** | Con 36 Tab sin pausa, el foco pasa la vitrina antes de que exista el visor: `app.js` lo monta con un `IntersectionObserver` (margen 140 px) cuando la sección entra en pantalla. 1,5 s después ya existe y Shift+Tab llega a él en 3 pasos. No se cambió. |
| Clic en el visor | **PASS** | El puntero quita `data-teclado` y el contorno queda en `none`. Captura `clic-visor.png`. |
| Texto al 200 % a 360 px | **PASS** | Se duplicó una vez el tamaño calculado de cada elemento. El documento mide 360 px; los tres `.filter-pill` y los ocho `.footer-notice .dato` quedan dentro y no sale ningún otro elemento no fijo ni decorativo. Capturas `texto-200-filtros.png` y `texto-200-pie.png`. Es una simulación por CSS, no el ajuste nativo del sistema. |
| Consola | **PASS** | 0 errores y 0 excepciones en las corridas de 3D móvil, teclado, texto ampliado y audio. |
| Salto en audio móvil | **PASS** | `movil/the-quiet-bloom.m4a` con red CDP de 40 kB/s y caché desactivada: con 16,2 s en búfer se saltó a 130,3 s. El navegador emitió `Range: bytes=1048576-` y recibió 206 `bytes 1048576-1430540/1430541`; reproduce en 131,8 s. Sin limitar la red, Edge descarga el archivo entero y no emite petición nueva. |

## Revisiones

- **Código, ronda 1** (Claude en la nube): 1 Blocker y 3 Major, corregidos en 55f3cb9 y verificados en vivo.
- **CSP, ronda 2** (Claude en la nube): 1 Major, el contorno de teclado cubría la vitrina y no el visor del detalle; corregido en 9832e80. Minor: comentario de `_headers` y hosts de Google Fonts en el CSP, corregidos en 9832e80. Minor aceptado: Safari de iOS 15 muestra la foto en lugar del 3D.
- **Diseño y accesibilidad**: auditoría CX-L01a (dos FAIL: foco invisible del visor y desborde con texto al 200 %) y su verificación CX-L01f en producción.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | Landing cerrada en #195 (PR #220); este change solo la publica. |
| Huecos y distancia | Sin cambios a tamaño normal. Con texto al 200 % los filtros y los datos del pie se acomodan en varias líneas dentro de 360 px. |
| Alcance de los patrones | Sin patrones nuevos; el contorno de foco aparece solo con teclado, en el visor de la vitrina y en el del detalle. |
| Símbolos | Sin símbolos nuevos ni cambiados. |
| Familia | Sin cambios visuales salvo el foco y el texto ampliado; el contorno usa la tinta de la casa y hereda el redondeo del visor. |

## Límites, costo y pendientes

**SKIP**: lector de pantalla real y medición física en iPhone/Safari; no hay dispositivo. Safari no ofrece las mismas señales `requestIdleCallback` y `saveData`, por lo que no se extrapola la medición. Lighthouse no sustituye las pruebas de accesibilidad de arriba.

El GLB observado se sirve completo y `model-viewer` utiliza descarga completa; Range no es requisito demostrado para esa carga. No se ha ensayado reanudación de GLB. La verificación de Search Console queda para Ignacio, con guía en [landing/README.md](../../../landing/README.md).

Las peticiones que invocan Pages Functions cuentan en la cuota compartida de Workers Free de 100 000 solicitudes al día; los recursos estáticos que no invoquen Functions son gratuitos. Sin analítica real, un supuesto de 1 000 visitas/día y 5 solicitudes de audio por visita serían 5 000 invocaciones/día (5 % de la cuota, antes de otros Workers); no es pronóstico ni consumo observado. Confirma las rutas de invocación generadas y el plan/uso efectivo de la cuenta antes de afirmar costo cero real. El nivel gratuito anunciado cuesta 0 dentro de sus límites, sin activar servicios de pago. [Precios de Functions](https://developers.cloudflare.com/pages/functions/pricing/) y [rutas de invocación](https://developers.cloudflare.com/pages/functions/routing/).

**Ensayo de recuperación (10 dic, 21:00)**: PASS. Se publicó el paquete de `19ee3b6` (despliegue `034c566d`): producción volvió a servir el CSP anterior (`font-src` con `fonts.gstatic.com`) en 27 s. Luego se republicó el paquete vigente (`84ddfbcc`) y producción volvió a `font-src 'self'`; el ciclo completo tomó 52 s. Recuperar una versión anterior es republicar el paquete de su commit con el mismo comando de despliegue; el panel de Cloudflare Pages también permite promover un despliegue anterior. Costo: plan gratuito de Cloudflare Pages, sin servicios de pago ni licencias nuevas.

**Límites conocidos (no bloquean)**: el visor 3D se crea cuando la vitrina entra en pantalla, así que un Tab muy rápido lo salta; a ritmo humano llega en el paso 34 con contorno visible. No se probó con un lector de pantalla real (TalkBack o VoiceOver); queda para la revisión en el teléfono.
