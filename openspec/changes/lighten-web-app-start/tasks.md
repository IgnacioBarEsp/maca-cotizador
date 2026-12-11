# Tareas de lighten-web-app-start (#233)

## 1. Implementación

- [x] 1.1 Generar las seis WOFF2 latinas con sus licencias y cargarlas solo en la web (`fb10997`).
- [x] 1.2 Precargar las fuentes en el service worker y fallar si una queda fuera (`fb10997`).
- [x] 1.3 Pasar `omitNativeOnlyData` solo en la web y comprobar la exportación de Android (`8b12c6d`).
- [x] 1.4 Sondeo de 12 s sin releer ni redibujar cuando no hay novedades, con la hora viva (`74c8a1f`).
- [x] 1.5 Replanear los recordatorios al cambiar el día en un sondeo sin novedades (`70923e4`).
- [x] 1.6 Prueba con `useSession` montado (`b5908c3`).
- [x] 1.7 Fallar el build si una ruta exportada o precargada recibiría 307 en Cloudflare (`1dc46af`).
- [x] 1.8 Línea base, diseño, deltas de `product-experience` y `product-orders`, y [E-065](../../../docs/residencia/evidence/E-065-web-fonts-qa.md).
- [x] 1.9 Revisión de Codex (11 dic): solo se publica la lectura más nueva y una lectura fallida se repite; replaneo cuando el reloj retrocede el mismo día; la guarda de rutas recorre todo `dist`. Tres pruebas con `useSession` montado que fallan sin el arreglo.
- [x] 1.10 Revisión del orquestador de `9f9e32b`: el envío de 400 ms se cancela al desmontar, una lectura vieja que falla no muestra aviso y espera como máximo un plan de recordatorios. Tres pruebas montadas que fallan sin el arreglo. El aviso repetido al atrasar el reloj queda para el S21.

## 2. Evidencia

- [x] 2.1 Vitest, `node --test`, TypeScript y OpenSpec estricto ([diseño](design.md#evidencia-local)).
- [x] 2.2 Exportaciones web y Android, y `wrangler deploy --dry-run`.
- [x] 2.3 Parte HTTP de la prueba de QA de #231 contra `wrangler dev`.
- [x] 2.4 Medir el arranque en Edge antes y después y llenar el hueco de [E-065](../../../docs/residencia/evidence/E-065-web-fonts-qa.md#arranque-en-edge) (orquestador): app lista en 3,580 ms contra 5,143 ms.
- [ ] 2.5 Aceptar `.woff2` en `test-qa-e2e.mjs` (#231) y correrla con navegador y sin conexión sobre QA tras fusionar.
- [ ] 2.6 Correr `npm run sdd:ready:propose -- --issue 233` con `gh` autenticado y resolver cualquier FAIL.
- [ ] 2.7 Revisión adversarial desde un contexto limpio.
- [ ] 2.8 Ensayar el rollback, revisar las guías de residencia (`residency-state-review.json`) y correr `npm run sdd:ready:archive -- --change lighten-web-app-start --run-local`.
- [ ] 2.9 Medir en Edge el redibujo de la agenda en un sondeo sin novedades; hoy solo lo cubre la prueba de `useSession` montado.
