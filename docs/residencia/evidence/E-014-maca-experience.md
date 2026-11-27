# E-014 — Experiencia MACA: sistema de diseño B, catálogo con fotos y receta

- **Estado:** implementado y verificado en el navegador con datos ficticios. La revisión adversarial y sus correcciones están en la sección final. La prueba de pasillo y TalkBack en el Galaxy S21 quedan pendientes; se hacen con el APK del cotizador.
- **Fecha:** 26 de noviembre de 2026.
- **Issue / change:** [#110](https://github.com/IgnacioBarEsp/maca-cotizador/issues/110) (también cierra [#42](https://github.com/IgnacioBarEsp/maca-cotizador/issues/42)) / `establish-maca-experience`.
- **Decisiones:** [D-045 y D-046](../03-decisions.md#experiencia-de-maca-14-a-26-de-noviembre-de-2026). Plan: [plan de experiencia](../ux/05-plan-de-experiencia-maca.md).

## Por qué

El 14 de noviembre la interfaz del bloque C4 se rechazó porque no se parecía al deck. Las capturas de ese día, en la carpeta privada, son el «antes».

Se conservó toda la lógica validada (E-012 y E-013) y se rehízo lo que ve la florista con la dirección B que eligió Ignacio.

## Verdad visual: referencia contra app

Las capturas de la app salen del recorrido automático en Edge, a 360 × 800 px, con la lista ficticia de las pruebas. Ningún precio, receta ni foto de MACA aparece en estas imágenes.

| Pantalla | Comparación |
|---|---|
| Cotizar (inicio) | ![Cotizar](img/E-014/comparacion-cotizar.png) |
| Catálogo de ramos | ![Catálogo](img/E-014/comparacion-catalogo.png) |
| ¿Qué lleva este ramo? | ![Receta](img/E-014/comparacion-receta.png) |

**Diferencias justificadas:**
- **«Cotizar este ramo» y «Por responder»** aparecen en la referencia, pero llegan con el cotizador (siguiente change). En la app, las tres formas de cotizar dicen «Muy pronto»: al tocarlas explican que llegan en la próxima versión, y ningún camino desde «Cotizar» edita el catálogo.
- **Barra de marca:** la referencia dice «Todo guardado»; la captura dice «Guardado solo aquí» porque ese navegador no entró con una cuenta. La barra solo dice «Todo guardado» cuando de verdad se guardó en la cuenta (revisión M3).
- **Pestañas:** la app muestra tres (Cotizar, Catálogo y Más) en lugar de cinco. Cotizaciones y Pedidos se agregan cuando existan, para no enseñar pestañas vacías.
- **Receta:** en 360 px el − y + baja a su propio renglón, debajo del nombre, porque sus botones son de 48 px. En la referencia, con botones más chicos, cabía en el mismo renglón.
- **Foto:** en la app, un ramo sin foto muestra las flores del deck y los botones «Tomar foto» y «Elegir de tus fotos». Con foto, se ve la foto (probado con una foto real en la carpeta privada).

Otras pantallas: [bienvenida](img/E-014/01-bienvenida.png), [cargar mi lista](img/E-014/03-cargar-lista.png), [flores e insumos](img/E-014/04-flores-e-insumos.png), [Más](img/E-014/07-mas.png) y [mis precios](img/E-014/08-mis-precios.png).

## Pruebas

| Paquete | Resultado |
|---|---|
| `product/server` | 88 de 88: las 82 anteriores más 6 del endpoint de fotos. Prueban que:<ul><li>el otro dispositivo descarga la foto, sin caché HTTP y con `nosniff`;</li><li>sin credencial se recibe 401;</li><li>más de 400 KB (leídos por partes, sin confiar en el encabezado), una foto vacía o un tipo distinto se rechazan;</li><li>una llave inválida se rechaza;</li><li>una llave no se sobrescribe: con la misma huella SHA-256 el reintento se acepta, y con otros bytes del mismo tamaño se rechaza;</li><li>una llave sin foto responde 404.</li></ul> |
| `product/app` | 97 de 97. Incluye:<ul><li>9 pruebas de fotos: cola de subida sin y con conexión, una foto tomada mientras se suben otras (revisión M1), rechazo del servidor, descarga una sola vez, llave inválida y tipo real por sus bytes;</li><li>5 del estado de guardado (revisión M3);</li><li>la prueba de vocabulario en 27 archivos, más un caso negativo que demuestra que detecta la palabra prohibida.</li></ul> |
| Tipos | `tsc` sin errores en la app y el servidor |
| Exportación web | PASS. El service worker precarga 7 archivos (1.4 MB, con las letras) |

## Accesibilidad

**Contraste (AA)** de los pares de color que usa la interfaz:

| Texto | Fondo | Contraste |
|---|---|---|
| Tinta | Crema | ≈ 8.2:1 |
| Gris secundario | Crema | ≈ 5.0:1 |
| Dorado oscuro | Dorado suave | ≈ 5.8:1 |
| Tinta oscura | Dorado del botón | ≈ 6.7:1 |
| Salvia oscura | Salvia suave | ≈ 6.1:1 |
| Papel | Tinta (botones) | > 9:1 |

El dorado de acento (#C9A227) nunca se usa para texto chico. El logo es una imagen de marca y lleva su nombre accesible.

**Controles:**
- todos tienen nombre accesible; el − y + dice qué flor cambia («Agregar uno de Rosa roja»);
- las áreas táctiles son de 48 px (− y +, opciones, selector y botones compactos) y los botones principales de 56 px;
- los campos tienen etiqueta visible;
- el error se anuncia en una región viva.
- la pastilla de la barra de marca mide 25 px a la vista y 48 px tocables, dentro de su contenedor, y se anuncia cuando cambia;
- auditoría en el DOM exportado (26 nov): 83 controles en 9 pantallas, todos con nombre y de 48 px o más, sin desborde horizontal a 360 px.

**Movimiento:**
- la respuesta al presionar dura 120 ms con escala 0.96;
- las superficies anchas cambian de fondo;
- el − y + responde sin animación (propiedad `instant`);
- con «reducir movimiento» no se anima nada.

**Pendiente en el S21:** TalkBack, la prueba de pasillo y el toque de la pastilla con el APK nuevo. Safari en iPhone: el formato JPEG de las fotos.

## Dependencias nuevas y licencias

| Paquete | Versión | Licencia |
|---|---|---|
| expo-font | 57.0.4 | MIT |
| react-native-svg | 15.15.4 | MIT |
| expo-image-picker | 57.0.22 | MIT |
| expo-image-manipulator | 57.0.23 | MIT |
| @expo-google-fonts/libre-caslon-text | 0.4.0 | MIT; letras OFL-1.1 |
| @expo-google-fonts/plus-jakarta-sans | 0.4.2 | MIT; letras OFL-1.1 |

No agregan servicios ni costos.

El logo es de MACA y se usa en su propia app. El repositorio es privado.

## Privacidad

- Las fotos reales de las fichas técnicas se extrajeron a la carpeta privada (`docs/residencia/private/fichas-fotos/`) para cargar el catálogo real (#43) y para la sesión con MACA. No se versionan.
- Las fotos que se suben viajan cifradas en tránsito, solo con la credencial del dispositivo, y en el teléfono quedan dentro del almacén cifrado. El servidor responde con `no-store`, para que el navegador no guarde una copia sin cifrar.
- **Formatos:**
  - En Android y en los navegadores que lo permiten se guarda WebP, que conserva el fondo transparente de las fotos recortadas.
  - En Safari de iPhone, que no genera WebP, la foto se guarda en JPEG sobre el color del marco (#EFE5D8).
  - En iPhone nativo se guarda JPEG; esa versión queda condicionada a la cuenta Apple (D-041).

## Seguridad de las fotos

| Amenaza | Control | Evidencia |
|---|---|---|
| Alguien sin cuenta lee o sube fotos | Las dos rutas exigen la credencial del dispositivo, igual que la sincronización | `images.test.ts`: sin credencial, 401 |
| Adivinar la llave de otra foto | Llave aleatoria de 128 bits (32 hex); el formato se valida antes de leer KV | Prueba de llave inválida |
| Llenar KV con archivos enormes | Límite de 400 KB leído por partes, sin confiar en el encabezado; foto vacía rechazada | Prueba de 413 y de cuerpo vacío |
| Subir un archivo que no es imagen | Solo JPEG, WebP o PNG; `nosniff` al servirla; la app etiqueta el tipo por sus bytes | Pruebas de tipo y encabezados |
| Reemplazar la foto de otra persona | Una llave no se sobrescribe; el reintento solo se acepta con la misma huella SHA-256 (mejor esfuerzo, porque KV no compara y escribe) | Prueba de otros bytes del mismo tamaño: 403 |
| Copia sin cifrar en la caché del navegador | `cache-control: private, no-store` | Prueba de encabezados |
| Una foto se pierde de la cola | La cola se relee y solo se quitan las llaves procesadas | Prueba de concurrencia (M1) |

**Riesgos aceptados:**
- Cualquier dispositivo vinculado lee cualquier foto, porque las dos cuentas son del mismo negocio.
- Las fotos reemplazadas no se borran de KV todavía (deuda registrada).

## Revisión adversarial (26 de noviembre de 2026)

Revisor independiente en solo lectura: 0 Blockers, 6 Majors, Minors y 2 preguntas.

| Hallazgo | Corrección |
|---|---|
| M1: una foto tomada mientras se subían otras se perdía de la cola | La cola se vuelve a leer al final y solo se quitan las llaves procesadas; prueba de concurrencia |
| M2: los errores al guardar o borrar no se veían | «Ramo» y «Flor o insumo» muestran el mensaje de error |
| M3: la barra decía «Todo guardado» con la sesión vencida o con avisos | Estado honesto (`saveStatus`): contraseña, actualización, avisos, guardando o sin internet; si pide acción, se toca y abre «Este teléfono y tu cuenta». Con 5 pruebas |
| M4: «Desde un ramo» llevaba a editar el catálogo | Las tres formas dicen «Muy pronto» hasta el cotizador; «próxima versión» en lugar de «siguiente entrega» |
| M5: áreas táctiles de 40 px y − y + animados | 48 px en − y +, opciones, selector y botones compactos; − y + sin animación |
| M6: en Safari de iPhone no se podían agregar fotos | Detección real de WebP; si no se puede, JPEG sobre el color del marco; el tipo se toma de los primeros bytes |
| Minors | <ul><li>Lectura del cuerpo por partes con límite.</li><li>Huella SHA-256 para el reintento.</li><li>`no-store` y `nosniff`.</li><li>Llave validada antes de pedirla.</li><li>Caché de fotos por almacén.</li><li>Botón «Quitar la foto».</li><li>Confirmación al salir de «Ramo» con Atrás o la flecha si hay cambios sin guardar (todavía no al cambiar de pestaña ni en «Flor o insumo»).</li><li>Atrás en «Mis precios» y en la cuenta.</li><li>«1½» en el − y +, y singular hasta 1.</li><li>Resumen «nombre ×cantidad».</li><li>Palabras restantes corregidas en la app, el almacén y el motor de sincronización, que ahora revisa la prueba.</li></ul> |

**Respuestas a las preguntas:**
- **iPhone o Safari:** se soporta por la web, con el formato JPEG de M6.
- **Lectura de fotos:** cualquier dispositivo vinculado lee cualquier foto, y es lo esperado, porque las dos cuentas son del mismo negocio. Queda escrito en el diseño del change.

**Re-verificación (26 nov):** el mismo revisor confirmó M1–M6 resueltos y 0 Blockers o Majors nuevos. De sus Minors se corrigieron:
- la pastilla de 48 px dentro de su contenedor, que se anuncia;
- el error de guardar, que la sincronización de fondo ya no borra;
- el texto de las dos specs y los conteos de tareas.

**Segunda revisión con otro modelo (26 nov):**
- Se pasaron los archivos críticos de las fotos y la sesión a un modelo local, qwen3-coder-30b en LM Studio, sin datos de MACA.
- Reportó 1 Blocker, 4 Majors y Minors. Todos se contrastaron con el código.
- **El Blocker** (dos subidas simultáneas con la misma llave) ya es un riesgo aceptado y documentado: KV no compara y escribe, y cada llave es aleatoria de 128 bits por teléfono.
- **Los Majors son falsos positivos:**
  - el servidor cuenta los bytes reales y cancela al pasar el límite;
  - una falla de red no saca la foto de la cola;
  - conservar el mensaje en la sincronización de fondo es la corrección de M2.
- **Los Minors** ya estaban cubiertos:
  - el tipo se valida antes de leer;
  - el cuerpo nulo se trata como vacío;
  - `keepImage` revisa el tamaño antes de guardar.
- Resultado: ningún cambio de código.

**Pendiente, sin bloquear:**
- confirmar al cambiar de pestaña con un ramo sin guardar, y en «Flor o insumo»;
- avisar cuando el servidor rechaza una foto;
- limpiar las fotos huérfanas en KV;
- miniaturas y lista virtualizada cuando el catálogo crezca.
