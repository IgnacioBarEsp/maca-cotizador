# E-032. Inicio de Cotizar A y retiro de la barra de marca

Cambio asociado a [#171](https://github.com/IgnacioBarEsp/maca-cotizador/issues/171) (`quote-entry-without-brand-banner`). Línea base anterior: `3a30373` (`origin/main`), DoR 13/13 PASS.

## Resumen del problema y solución verificada

| Aspecto | Comportamiento previo (`3a30373`) | Comportamiento verificado (`quote-entry-without-brand-banner`) |
| --- | --- | --- |
| Barra superior de marca (`BrandBar`) | `Root.tsx` montaba `BrandBar` en `Cotizar`, `Pedidos` y `Catálogo` (~136 px verticales en cada pestaña) | Retirada de `Root.tsx`, `HomeScreen.tsx`, `OrdersScreen.tsx` y `CatalogScreen.tsx`; las tres pestañas abren directo en su encabezado de contenido. El logotipo se conserva en bienvenida/bloqueo; el estado de guardado (`saveStatus`), «Tu cuenta y este teléfono» y los avisos accionables (`needs_password`, `revoked` aun con `linkedCode: null`, `update_required`, pendientes/conflictos) se conservan en `AjustesScreen.tsx`. Si hay borrador sin guardar en `Precios y descuentos`, `AjustesScreen` lo mantiene montado (oculto) al visitar otras subrutas como Cuenta |
| Modalidades y fotos en **Cotizar** | Tarjetas blancas con sombra, `<Eyebrow>Nueva cotización</Eyebrow>`, ilustraciones de caja y `<Tag>Muy pronto</Tag>` que al tocarlo abría un `<Notice>` | Título directo `¿Qué vamos a cotizar hoy?` y filas planas con las 3 fotos demo locales (`product/app/assets/demo/*.webp`): las disponibles (`Desde un ramo` y opcionalmente `Por presupuesto` / `Ramo especial` via `availableWays`) miden `>= 84 px` con foto `64 × 64 px`, título `22/28` y chevrón; las futuras («Muy pronto») usan foto `48 × 48 px`, título `18/24` y texto plano «Muy pronto» sin abrir flujo |
| **Pendientes** y acceso **Ver todas** | Tres secciones separadas (`Por responder`, `Vencidas`, `Borradores`) y botón secundario «Tus cotizaciones» | Bloque único «Pendientes» con conteo real total y hasta 3 filas resumidas ordenadas numéricamente por prioridad/fecha (`Date.parse`) con cliente recortable y `· Estado · dd/mm` fijo sin truncar (`flexShrink: 0`) ni omitir la fecha en `accessibilityLabel`; debajo, fila plana «Ver todas» (`>= 48 px`, `accessibilityLabel="Ver todas las cotizaciones"`) abriendo `QuoteHistoryScreen` completo en «Todas», más fila «Agregar mis ramos» si el catálogo está vacío y preservación de `api.lockNote` |
| Contraste en selector de **Catálogo** | `Segmented` usaba tarjeta blanca sobre fondo beige con contraste `1.24:1` en activo y `1.63:1` en texto | `Segmented` (`kit.tsx`) usa fondo activo en tinta oscura (`#2E4A63`) con borde `#2E4A63` y texto `#FBF9F5` (`8.78:1` frente al activo; `8.20:1` frente a la base `#F5F1EA`), cumpliendo `>= 3:1` para controles y `>= 4.5:1` para texto |

## Decisión aprobada y auditoría visual (Protocolo 08)

- **Modelo mental y fuente:** la florista abre la app y elige de inmediato cómo empezar una cotización nueva o retoma una pendiente, y con «Ver todas» accede al historial completo, sin ocupar parte de la pantalla con un banner repetido (`#171`, `05-plan-de-experiencia-maca.md`).
- **Ronda 1 y elección aprobada:** el **2 de diciembre de 2026** Ignacio eligió Inicio **A** con fotos en «Por presupuesto» y «Ramo especial» y pidió retirar el banner superior de marca de todas las pestañas, ajustar las futuras a tamaño menor mientras dicen «Muy pronto» (y al tamaño completo de «Desde un ramo» cuando operen), y renombrar «Tus cotizaciones» a «Ver todas».
- **Ronda 2 (tras revisión adversarial):** se corrigió el contraste de `Segmented` en Catálogo (`>= 8.2:1`), el truncado/etiqueta de `Pendientes` a `320 px`, el desempate numérico por fecha, el estado `revoked` con `linkedCode: null`, el borrador oculto en Ajustes al visitar Cuenta y el aviso conciso en `AjustesScreen` sin línea instructiva ni repetición de estado.
- **Pantalla aprobada de referencia:** [prototipo de Inicio de Cotizar A sin barra / E-015](E-015-build-quoter.md) y tipografía de [contrato visual](../ux/07-contrato-visual.md) (`type.display`, `22/28`, `18/24`, `TARGET = 48`).

### Capturas e integridades (Edge con datos ficticios)

- `docs/residencia/evidence/E-032/inicio-reposo.png` (`360×800`, `sha256: A6FA7FA0FBB8B933F7767786983286CB2910868E96034A211F4D269181B08A6E`)
- `docs/residencia/evidence/E-032/inicio-320.png` (`320×560`, `sha256: D457C0C62449CF8B65ADBB17C0833EC15F36AC56A719B674242344B678B611E6`)
- `docs/residencia/evidence/E-032/pedidos-sin-barra.png` (`360×800`, `sha256: BB182E8550B8EC06011F8A75573CF20C0BF7C666F8AC619C02106F50FC5DC923`)
- `docs/residencia/evidence/E-032/catalogo-sin-barra.png` (`360×800`, `sha256: 0336268B86EFF34FCB3CA1DCC1B80A5C4388025C4F21D1B910CCA5DE48FD2D7A`)
- `docs/residencia/evidence/E-032/ajustes-aviso.png` (`360×800`, `sha256: CC4CA53A499AEE550A951592FE8AFC87004181F8CF6263D63FB7791A459741BF`)

### Resultados de prueba en frío y primer vistazo (Gemma 4 `google/gemma-4-12b-qat`)

- `inicio-reposo.png`: prueba en frío **PASA** · primer vistazo **PASA** (1. texto grande y azul superior, 2. iconos/fotos a la izquierda, 3. barra de navegación inferior). Respuesta observada: *"Es el menú principal para elegir cómo quiero empezar una cotización nueva o revisar las que tengo pendientes."* / *"Empezar a armar una cotización eligiendo una de las tres opciones principales (desde un ramo, por presupuesto o especial)."*
- `catalogo-sin-barra.png`: prueba en frío **PASA** · primer vistazo **PASA** (1. imagen cálida del ramo, 2. rectángulo azul oscuro `Ramos` activo arriba a la izquierda, 3. pequeño recuadro amarillo inferior). Respuesta observada: *"Es el listado de todos los ramos y productos que tengo disponibles para elegir cuando voy a armar una cotización."* / *"Entrar a ver los detalles, la composición o las fotos del 'Ramo ficticio'."*
- [Ajustes con aviso](E-032/integracion/ajustes-aviso.png): prueba en frío **PASA** para configurar el taller y ubicar la cuenta. Gemma identificó los ajustes generales y eligió verificar la seguridad de la cuenta en este teléfono. Primer vistazo **PASA**, con el aviso azul primero. [Resultado](E-032/integracion/ajustes-aviso.png.frio.json).
- [Agenda integrada con #167](E-032/integracion/pedidos-sin-barra.png): prueba en frío **PASA**. Gemma reconoció las entregas del día, propuso buscar una entrega y reconoció la flecha del filtro como posible entrada a otros días. Primer vistazo **PASA**, con «Hoy» antes que el buscador y la barra inferior. [Resultado](E-032/integracion/pedidos-sin-barra.png.frio.json).
- Se conservan las capturas y [resultados de la primera iteración](E-032/iteracion-inicial.md). Las capturas de la integración tienen sus SHA-256 en los dos registros JSON. Se comprobó que LM Studio quedó sin modelos cargados al terminar.

### Tabla de autoauditoría (Paso 5 · Protocolo 08)

| Medida | Estado en `E-032` | Detalle |
| --- | --- | --- |
| Elementos visibles (`<= 12`) | **PASS** (`11` en Cotizar; `<= 12` en Catálogo y Ajustes) | Cotizar a `360 px` tiene `11` piezas según criterio del protocolo: título (1), tres filas (3), tres fotos (3), cabecera `Pendientes` (1), contador `4` (1), lista creciente de pendientes (1) y fila `Ver todas` (1). Catálogo (`7`) y Ajustes con aviso (`8`) también cumplen `<= 12` |
| Líneas de ayuda (`0`) | **PASS** | `0` líneas instructivas en Cotizar, Catálogo y Ajustes (`Hay un aviso de cuenta en «Tu cuenta y este teléfono».` indica ubicación sin frase imperativa/instructiva y desaparece la alerta anterior al tocar «Muy pronto») |
| Momentos dorados | **PASS** | La integración conserva el precio del ramo en Catálogo, el lazo de Ajustes y las jerarquías aprobadas de Cotizar y Pedidos. |
| Tarjetas o fondos blancos sin interacción (`0`) | **PASS** | Filas planas sobre `#F5F1EA` en Cotizar y Ajustes; en Catálogo solo la tarjeta/botón del ramo y el buscador son interactivos |
| Píldoras, chips, badges o eyebrows (`0`) | **PASS** | Cotizar evita esos patrones. El selector de Catálogo conserva el contraste aprobado. La Agenda de #167 usa el título como selector en el lugar. |
| Datos repetidos (`0`) | **PASS** | Los conteos del catálogo y de pendientes aparecen una vez. El estado concreto de la sesión se muestra en la fila Cuenta. La Agenda muestra «Hoy» en el título que abre el filtro. |
| Prueba del recién llegado (5 s) | **PASS** (Cotizar/Catálogo/Ajustes evaluados por respuesta observada de Gemma) | En la vista sin instrucciones: Cotizar comunica el menú para cotizar hoy o abrir pendientes/`Ver todas`; Catálogo comunica el inventario para cotizar; Ajustes comunica configuración del negocio y destaca en primer lugar el aviso superior de cuenta |
| ¿Se arregla con el dato? (paso 0) | **PASS** (documentado) | `Ver todas` aclara el acceso al historial completo; retirar `BrandBar` recupera ~136 px reales en las 3 pestañas; el tamaño `64 px` vs `48 px` y «Muy pronto» comunican disponibilidad real |
| Prueba en frío (Gemma 4) | **PASA** | Cotizar, Catálogo, Ajustes y Pedidos comunican la tarea presente en cada pantalla. |
| Línea de propósito (`0`) | **PASS** | Cero líneas explicativas bajo el título en Cotizar, Pedidos, Catálogo y Ajustes |
| Primer vistazo (Gemma 4) | **PASA** | En Pedidos se observa primero «Hoy». En Ajustes con una sesión que requiere atención, se observa primero el aviso de cuenta. |
| Tamaños de texto | **PASS** | Cotizar usa `type.display` (`28 px`), `22/28 px` en fila activa (`Desde un ramo`), `18/24 px` en futuras y pendientes, `type.small` (`13/19 px`) y `15.5 px` en `Ver todas` / navegación |
| Contraste de texto `>= 4.5:1` y controles `>= 3:1` | **PASS** | Tinta `#2E4A63` (`8.20:1`), gris `#5E6873` (`5.04:1`), enlace `#4A6D8C` (`4.84:1`) sobre `#F5F1EA`; selector `Segmented` activo `#FBF9F5` sobre `#2E4A63` (`8.78:1`) y contorno/botón `#2E4A63` sobre `#F5F1EA` (`8.20:1`) |
| Objetivos de `>= 48 px` | **PASS** (medido a `360×800` y `320×560`) | `test-quote-entry.mjs` verifica con `boundingBox()` a `360×800` y `320×560`: fila activa `>= 84 px`, las 3 filas de `Pendientes` `>= 56 px`, y `Ver todas` `>= 48 px` |

## Revisión adversarial independiente (Codex CLI)

Se ejecutaron revisiones adversariales independientes (`gpt-6.2-sol`, sandbox `read-only`) cubriendo ambas mitades (**código** y **diseño UX**):

- **Ronda 1:** se encontraron tres problemas de código en el aviso revocado, el borrador en Ajustes y la fecha de Pendientes a 320 px. La revisión de diseño señaló el contraste de Catálogo y la jerarquía heredada de Agenda. La integración con #167 resolvió esta última y la sección visual conserva ambas observaciones.
- **Ronda 2:** OpenCode revisó un escenario ficticio de cada mitad. El borrador de Precios y descuentos podría sobrevivir a un cambio de taller. La prueba Edge de cambio de ámbito cubre ese escenario y no reprodujo el defecto. En diseño, señaló que al abrir el historial completo una cotización deja su posición por prioridad. El historial abre en Todas por la elección de Ignacio y cada fila de Pendientes abre directamente la cotización que se quiere retomar.

### Retoma de la orquestación

- DoR 13/13 y OpenSpec estricto. Restauré los quince escenarios del contrato de cotización y la navegación de cinco pestañas que se perdían al sustituir el requisito durante el archivo. Se actualizó el acceso «Ver todas» y el grupo «Pendientes».
- PASS App 484 pruebas de Vitest, 9 de Node y tipos. Edge reconfirmó las cuatro combinaciones de modalidades y la apertura de Cuenta. Rutas y edición de Ajustes 15/15. El caso de taller ficticio A → B comprueba que un borrador de precios oculto queda confinado a su ámbito.
- La integración combina «Ver todas» con el filtro de título aprobado. OpenCode propuso casos de retorno desde detalle, búsqueda global y reinicio al volver a Inicio. Edge verificó los tres y mantuvo la apertura del pedido vinculado. Antigravity (Gemini Hydrogen) revisó el recorrido Android de foco y doble Atrás. El recorrido nativo y TalkBack se verificaron en el lote de Android descrito abajo.

La integración pasó 489 pruebas de Vitest, 9 de Node y tipos. Los recorridos Edge de Inicio y filtros pasaron a 360 y 320 px. El recorrido conjunto de filtros y Ajustes pasó 16 de 16. La Agenda calcula el día local una sola vez por recorrido de la lista. La prueba existente de 500 pedidos volvió a cumplir sus 50 ms sin cambiar el límite.

La reversión se aplicó a un índice Git temporal y reprodujo exactamente el árbol de #167 (`795aedf`). Shared pasó 107 pruebas y tipos. La exportación local web terminó con ocho archivos precargados (2604 KB). Los avisos de `NO_COLOR` del empaquetador aparecen porque `FORCE_COLOR` está presente y no afectan la salida.

## Verificación automática y local

| Validación | Resultado |
| --- | --- |
| Shared (`product/shared`) | `typecheck` PASS · `vitest run`: 11 archivos, 107 pruebas PASS |
| App (`product/app`) | `typecheck` PASS · `vitest run`: 47 archivos, 484 pruebas PASS · Node `--test`: 9 pruebas PASS · `export:web:local`: 8 archivos precargados (2601 KB) |
| Edge (`scripts/test-quote-entry.mjs`) | PASS · `360×800` y `320×560` con 0 `pageerror` (`BrandBar` ausente en `Cotizar`/`Pedidos`/`Catálogo`, fotos `64×64` vs `48×48`, las 4 combinaciones `availableWays` y callbacks `presupuesto`/`especial`, «Muy pronto» no interactivo, `Pendientes` numérico sin truncar fecha/estado, `Ver todas` en `Todas`, `boundingBox()` >= 84/56/48 px en ambos anchos, alertas `needs_password`/`revoked`/`update_required` en Ajustes, catálogo vacío y `lockNote`) |
| Edge (`scripts/test-settings-routes.mjs`) | PASS · 14/14 pruebas PASS tras retirar `BrandBar` (incluye conservación de borrador en `Precios y descuentos` tras bloqueo, cambio a `Catálogo`, regreso a Ajustes, visita a `Tu cuenta y este teléfono` y conflicto remoto) |
| Android 15 en emulador de 16 KB | PASS · «Ver todas» abre la lista completa y la reapertura vuelve a mostrar todos los estados. También se comprobó la apertura del aviso de cuenta y el comportamiento de Atrás en Agenda. PASS · TalkBack activo durante el historial, el regreso desde un borrador y la apertura del aviso de sesión desvinculada. |


## TalkBack y aviso de cuenta en Android · 4 de diciembre de 2026

«Ver todas» abrió la lista de todos los estados con TalkBack activo. Al volver desde una cotización en «Borradores», el filtro se conservó. Volver a Inicio y tocar «Ver todas» otra vez restableció la lista completa. Los filtros y su foco se documentan en [E-025](E-025-list-title-filters.md).

Con el estado ficticio `revoked` y el dispositivo sin vínculo, Ajustes mostró el [aviso de cuenta](E-032/android-ajustes-revocado.png). Su botón abrió [«Tu cuenta y este teléfono»](E-032/android-cuenta-revocada.png) y TalkBack enfocó el título. Se comprobó el estado «este teléfono se desconectó de la cuenta» sin introducir credenciales. APK de prueba, SHA-256 `D492DD3C0E561E22F2D89866D6D078B816012E3F36EF95F692BADF46495EE2E8`.
