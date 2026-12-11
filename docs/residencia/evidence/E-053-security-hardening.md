# E-053 — Endurecimiento tras la auditoría X-02

Evidencia local del [cambio #247](https://github.com/IgnacioBarEsp/maca-cotizador/issues/247), 10 de diciembre de 2026, sobre la base `f4652ee`. Nada se desplegó: la comprobación en producción queda pendiente.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Worker, pruebas | PASS | Vitest, 154 de 154 en 18 archivos, 8 de ellas nuevas en `hardening.test.ts`; script de respaldo 7 de 7; `tsc` sin errores. |
| Tope de cuerpo | PASS | 413 en `link` con y sin longitud declarada y en un `push` de más de 4 MB; un cuerpo normal sigue en 409 o 400 según el caso. |
| Límite de tasa | PASS · local | 429 por IP y por cuenta con un limitador simulado; `/health` no cuenta y un limitador caído deja pasar. `wrangler deploy --dry-run` reconoce el binding. Su disponibilidad en la cuenta gratuita no se ha comprobado. |
| Archivos de `vendor/` | PASS | SHA-256 de model-viewer 4.0.0 y de los tres archivos de Draco iguales a los que servía jsDelivr. |
| 3D con texturas | PASS | Edge 158 headless con SwiftShader, 360 × 800 y 1280 × 800, sobre `wrangler pages dev` con las cabeceras reales: Lyla carga con su textura, 0 violaciones de CSP, 0 errores de consola y 0 peticiones externas. |
| Publicaciones de Instagram | PASS | 6 marcos cargados y 0 violaciones de CSP. El aviso «unload is not allowed» sale de los marcos de Instagram y también aparece con la versión anterior. |
| Comparación visual | PASS | Portada en Día, Atardecer y Noche a 360 × 800 y Día a 1280 × 800: 0 píxeles distintos (umbral 16 de 255) frente a `origin/main`. Las demás secciones no se compararon píxel a píxel. |
| Lighthouse móvil local | PASS · dentro de la variación | 12.8.2, cinco corridas alternadas por versión. Rendimiento: anterior 86–89, mediana 87; nueva 83–89, mediana 86. Accesibilidad, buenas prácticas y SEO: 100 en todas. El servidor local no equivale a producción; la medición de producción está en [E-049](E-049-landing-publicada.md). |
| Paquete | PASS | `qa-paquete.mjs` pasa sobre el paquete y falla con `README.md` dentro y con un script en línea editado sin su hash. `README.md` y `qa-paquete.mjs` responden 404 en el servidor local. |
| Producción, revisión adversarial | SKIP | Pendientes de la publicación y de una revisión independiente. |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | La landing cerrada en #195 (PR #220); este change no elige ni cambia diseño. |
| Huecos y distancia | Sin cambios: portada idéntica en las cuatro combinaciones comparadas. |
| Alcance de los patrones | Sin patrones nuevos ni cambiados. |
| Símbolos | Sin símbolos nuevos ni cambiados. |
| Familia | Mismas fuentes, colores y visor; solo cambia de dónde se cargan los scripts. |

## Avisos y límites

El aviso «code had hung» de workerd aparece una vez por corrida y está clasificado en [E-038](E-038-encrypted-backup-and-restore-drill.md). Los avisos «GPU stall due to ReadPixels» vienen de la lectura de píxeles de la propia sonda.

Lo diferido, los avisos de npm audit y la pregunta abierta sobre revocar dispositivos están en el [diseño del cambio](../../../openspec/changes/harden-security-after-audit/design.md#diferido-y-documentado).
