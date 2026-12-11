# E-054 — Endurecimiento tras la auditoría X-02

Evidencia local del [cambio #247](https://github.com/IgnacioBarEsp/maca-cotizador/issues/247), 10 de diciembre de 2026, sobre la base `f4652ee`. Nada se desplegó: la comprobación en producción queda pendiente. Parte de la auditoría X-02 (informe INFORME-X02-seguridad) y cierra la revisión INFORME-X02-revision; ambos informes se conservan fuera del repositorio.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Worker, pruebas | PASS | Vitest, 155 de 155 en 18 archivos, 9 de ellas nuevas en `hardening.test.ts`; script de respaldo 7 de 7; `tsc` sin errores. |
| Tope de cuerpo | PASS | 413 en `link` con y sin longitud declarada y en un `push` de más de 4 MB; un cuerpo normal sigue en 409 o 400 según el caso. |
| Límite de tasa | PASS · local | 429 por IP (IPv6 por /64) y por cuenta con un limitador simulado; `/health` no cuenta y un limitador caído deja pasar. `wrangler deploy --dry-run` reconoce el binding. La revisión lo repitió con `wrangler dev`: de 320 peticiones sin credencial, 296 recibieron 401 y 24 recibieron 429. Su disponibilidad en la cuenta gratuita no se ha comprobado. |
| Cuota diaria de solicitudes (m3) | WARN · parcial, riesgo aceptado | El límite acota D1 y CPU, pero un 429 ya invocó al Worker y cuenta en las 100 000 solicitudes diarias. Una sola dirección aún puede agotarlas; la app sigue sin conexión y no pierde datos. Protegerla exige un dominio propio con una regla de WAF. |
| App ante 413 y 429 | PASS | `http-transport.test.ts`: dos rechazos seguidos dejan el cambio en la cola con «1 por enviar al tener internet»; el siguiente envío lo aplica una sola vez con el mismo `opId` y queda «Todo guardado». La cola de fotos se detiene con el primer 429 y conserva las pendientes. App: 640 pruebas en 57 archivos; `tsc` sin errores. |
| Archivos de `vendor/` | PASS | SHA-256 de model-viewer 4.0.0 y de los tres archivos de Draco iguales a los que servía jsDelivr. |
| 3D con texturas | PASS | Edge 158 headless con SwiftShader, 360 × 800 y 1280 × 800, sobre `wrangler pages dev` con las cabeceras reales: Lyla carga con su textura, 0 violaciones de CSP, 0 errores de consola y 0 peticiones externas. |
| Publicaciones de Instagram | PASS | 6 marcos cargados y 0 violaciones de CSP. El aviso «unload is not allowed» sale de los marcos de Instagram y también aparece con la versión anterior. |
| Comparación visual | PASS | Portada en Día, Atardecer y Noche a 360 × 800 y Día a 1280 × 800: 0 píxeles distintos (umbral 16 de 255) frente a `origin/main`. Las demás secciones no se compararon píxel a píxel. |
| Lighthouse móvil local | PASS · dentro de la variación | 12.8.2, cinco corridas alternadas por versión. Rendimiento: anterior 86–89, mediana 87; nueva 83–89, mediana 86. Accesibilidad, buenas prácticas y SEO: 100 en todas. El servidor local no equivale a producción; la medición de producción está en [E-049](E-049-landing-publicada.md). |
| Paquete | PASS | `qa-paquete.mjs` pasa sobre el paquete y falla con `README.md` dentro y con un script en línea editado sin su hash. `README.md` y `qa-paquete.mjs` responden 404 en el servidor local. |
| Reversa | PASS en la landing · SKIP en el Worker | Republicar el paquete anterior de Pages se ensayó en [E-049](E-049-landing-publicada.md#límites-costo-y-pendientes). La del Worker (`wrangler rollback`) está documentada en el [diseño](../../../openspec/changes/archive/2026-12-11-harden-security-after-audit/design.md#migration-plan) y no se ejecutó. Sin migraciones ni datos que revertir. |
| Producción | SKIP | Pendiente de publicar: cabeceras, 3D, 404 de los archivos internos, `/health` y sincronización. |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | La landing cerrada en #195 (PR #220); este change no elige ni cambia diseño. |
| Huecos y distancia | Sin cambios: portada idéntica en las cuatro combinaciones comparadas. |
| Alcance de los patrones | Sin patrones nuevos ni cambiados. |
| Símbolos | Sin símbolos nuevos ni cambiados. |
| Familia | Mismas fuentes, colores y visor; solo cambia de dónde se cargan los scripts. |

## Revisión adversarial

Contexto limpio, solo lectura, sobre `ae338b9`: 0 Blocker, 1 Major, 5 Minor y 2 Question.

| Hallazgo | Cierre |
|---|---|
| Major: el código y el diseño daban por protegida la cuota diaria | Corregido el texto en `index.ts`, `wrangler.app.jsonc` y el diseño; m3 queda parcial, con su riesgo aceptado. `/health` sigue fuera del límite, con su razón. |
| Minor 1: el cliente sin pruebas ante 413 y 429 | Corregido con pruebas en la app. |
| Minor 2: con 429 la cola de fotos seguía enviando | Corregido: se detiene y conserva las pendientes. |
| Minor 3: una foto con 429 al bajar queda vacía hasta volver a la pantalla | Aceptado: igual que sin conexión y poco probable. |
| Minor 4: la llave usaba la IPv6 completa | Corregido: cuenta por /64. |
| Minor 5: la licencia de Draco era solo un enlace externo | Corregido: enlaza el texto de Apache-2.0 que viaja en `vendor/`. |
| Las dos preguntas | Respondidas en el [diseño](../../../openspec/changes/archive/2026-12-11-harden-security-after-audit/design.md#respuestas-a-la-revisión-adversarial). |

Las correcciones posteriores a la revisión se comprobaron con pruebas; no hubo una segunda ronda independiente.

## Avisos y límites

El aviso «code had hung» de workerd aparece una vez por corrida y está clasificado en [E-038](E-038-encrypted-backup-and-restore-drill.md). Los avisos «GPU stall due to ReadPixels» vienen de la lectura de píxeles de la propia sonda.

Lo diferido y los avisos de npm audit están en el [diseño del cambio](../../../openspec/changes/archive/2026-12-11-harden-security-after-audit/design.md#diferido-y-documentado). **Pregunta abierta para Ignacio:** hoy cualquiera de las cuentas autorizadas puede revocar el dispositivo de otra, como piden D-020 y CA-CAL-05; falta decidir si se mantiene cuando haya más de dos cuentas.
