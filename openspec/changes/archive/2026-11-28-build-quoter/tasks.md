Originating issue: [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112), que cierra [#45](https://github.com/IgnacioBarEsp/maca-cotizador/issues/45), [#47](https://github.com/IgnacioBarEsp/maca-cotizador/issues/47), [#50](https://github.com/IgnacioBarEsp/maca-cotizador/issues/50), [#51](https://github.com/IgnacioBarEsp/maca-cotizador/issues/51) y [#53](https://github.com/IgnacioBarEsp/maca-cotizador/issues/53), y avanza [#46](https://github.com/IgnacioBarEsp/maca-cotizador/issues/46), [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54) y [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91).

Cada tarea se marca solo cuando su evidencia existe.

Las tareas van en orden de valor para la sesión del 2 o 3 de diciembre: cada grupo deja la app usable aunque el siguiente no esté listo.

## 1. Preparación

- [x] 1.1 Crear el issue del change con la Historia Original, la Enriquecida y el bloque de readiness, con estas superficies:
  - `documentation`, `ui`, `auth-security`, `backend-api`, `data-migration-sync` e `infra-deploy`.

  Además: agregarlo al Project y comentar en #45 a #54, #91 y #92 qué entra y qué no.
  - **Evidencia:** salida de `npm run sdd:ready:propose -- --issue 112` sin FAIL.
  - Hecho el 27 nov: [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112) en el Project (En progreso, fase 4 Cotizador, fecha objetivo 2 dic); gate de propose 13 PASS y 0 FAIL; comentarios de alcance en #45 a #54, #91 y #92.
- [x] 1.2 Registrar D-047 (herramientas de diseño y movimiento; diseño, decisión 11) en `03-decisions.md`.
  - Agregar las deltas del diccionario en `10-data-model.md`:
    - `quote.validUntil`;
    - `setting.quoteValidDays`;
    - `recipeUnit` en la línea.
  - Agregar «Vencida» como estado derivado en la sección 5.
  - **Evidencia:** el diff de los dos documentos, con el enlace al diseño.
- [x] 1.3 Instalar con `npx expo install` y fijar versiones exactas:
  - `react-native-reanimated` 4.5.1 y `react-native-worklets` 0.10.1;
  - `expo-haptics` 57.0.3;
  - `expo-sharing` 57.0.27;
  - `react-native-view-shot` 5.1.0.

  Después, poner en cola el APK de vista previa (6.3) para sacarlo de la ruta crítica.
  - **Evidencia:** `package.json` y `package-lock.json` con versiones exactas, `npm ls` sin conflictos de pares, tipos limpios y pruebas de la app en verde.
  - Hecho el 27 nov: las cinco versiones exactas en `package.json` coinciden con `bundledNativeModules.json` de Expo 57.0.26; `npm ls` sin conflictos; `tsc` limpio; app 137/137. El APK de vista previa salió de la ruta crítica: x86_64 en el emulador (Codex) y arm64 para el S21, con 20 librerías alineadas a 16 KB.

## 2. Dominio compartido

- [x] 2.1 Crear `product/shared/src/domain/quote.ts` con:
  - las líneas desde un ramo, con tamaño, temporada, nombre, tipo, `recipeUnit` y nota;
  - los totales y la revisión del precio final;
  - la detección de líneas con precio desactualizado;
  - las transiciones de estado;
  - la fecha local de vigencia en `America/Mexico_City`, con respaldo UTC−6.

  **Pruebas:**
  - CA-COT-01 (260.00, 180.00 y 175.00; ×2.1000 con 210.00);
  - CA-COT-02 (sin factor, debajo del costo sin factor, descuento);
  - CA-COT-06 (desactualizado y precio final intacto);
  - CA-COT-08 (temporada);
  - el tamaño ×2;
  - las transiciones válidas e inválidas;
  - la vigencia cerca de la medianoche local.
  - **Evidencia:** pruebas de shared N/N.
- [x] 2.2 Crear las reglas de `quote` y `client` en el diccionario, más `setting.quoteValidDays`:
  - la consistencia de costo, referencias y factor efectivo con las líneas (`bad_fields:costCents:calculo`);
  - el teléfono en E.164;
  - los campos que solo escribe el servidor.

  Incluir casos negativos de cada regla.
  - **Evidencia:** pruebas de shared N/N.

## 3. Servidor

- [x] 3.1 En `sync.ts`, para `quote`:
  - transiciones del modelo de datos, sección 5;
  - congelamiento después de `enviada`;
  - `entry` inmutable;
  - consistencia de los totales.

  Para `client`: rechazar `mergedInto` y `anonymizedAt` que envíe un teléfono. Ninguna lectura nueva de D1.
  - **Evidencia:** pruebas negativas en `workerd` (transición inválida, edición de una enviada, totales falsos, campo del servidor, teléfono sin normalizar) y el conteo de sentencias sin cambio.
- [x] 3.2 Reescribir las pruebas del servidor y el simulador con una fábrica de cotizaciones y clientes ficticios válidos. El simulador normaliza el teléfono al capturar, como la app.
  - **Evidencia:** suite del servidor N/N y simulador de convergencia en verde con la semilla del CI.

## 4. App: cotizar

- [x] 4.1 Crear el repositorio de cotizaciones y clientes en `product/app/src/quote/`:
  - validación con el diccionario antes del outbox;
  - el borrador nace al primer cambio;
  - autoguardado tras 1.5 s sin cambios y al salir, encadenado con `prevOpId`;
  - enviar, aceptar, rechazar y cancelar;
  - «Hacer otra versión» y «Guardar como ramo nuevo»;
  - clientes con búsqueda por nombre sin acentos o por teléfono.
  - **Evidencia:** pruebas de integración de CA-COT-04 (el ramo no cambia), CA-COT-06 (enviada no cambia; borrador avisa) y de «solo mirar no guarda».
- [x] 4.2 Crear la pantalla de cotización. Se abre desde «Cotizar → Desde un ramo» y desde «Cotizar este ramo» en «Ramo». Contiene:
  - la foto y la receta con − y +;
  - «Cambiar por…», «Quitar» y «Agregar flor o insumo»;
  - tamaños y «Usar precios de temporada»;
  - el bloque «Precio al 100 %» con las otras referencias y «Te cuesta»;
  - el precio final con «tu costo ×» y su posición;
  - los motivos rápidos;
  - el aviso de precios desactualizados con «Usar los precios de hoy».
  - **Evidencia:**
    - capturas junto a la pantalla 3 de la dirección B;
    - el conteo de toques (meta: el precio en 2 o 3);
    - prueba del motivo obligatorio al enviar con descuento (`quote/repository.test.ts`, «avisa de descuento…»); no hay prueba de componente de React Native.
- [x] 4.3 Crear «¿Para quién es?» dentro de la cotización: buscar o crear un cliente con nombre, teléfono y canal, con aviso de teléfono repetido.
  - Agregar «Clientes» en «Más», con la ficha y sus cotizaciones.
  - **Evidencia:** prueba de búsqueda por teléfono en otro formato, prueba de «enviar sin cliente pide cliente» y capturas.
- [x] 4.4 Crear «Lista para enviar»:
  - la tarjeta como la verá el cliente, con la nota «No incluye tus costos ni tus precios de referencia.»;
  - «Compartir por WhatsApp» (hoja del sistema; en web, compartir del navegador o copiar);
  - «Compartir como imagen» (view-shot con expo-sharing; en web, solo si `canShare` acepta archivos);
  - «Ya la envié»;
  - para una cotización enviada: «Ya aceptó», «No le interesó», «Hacer otra versión» y «Cancelar» en más opciones.
  - **Evidencia:**
    - la prueba del texto con valores centinela (CA-NOT-01);
    - la prueba de que compartir marca `enviada` con vigencia;
    - capturas junto a la pantalla 4 de la dirección B;
    - la captura de la imagen generada en Edge y en el S21.
    - Cumplida (28 nov 2026): `quote/share.test.ts` («comparte solo los campos públicos (CA-NOT-01)», con centinelas de costo, receta, nota y teléfono); `quote/repository.test.ts` («pide cliente antes de enviar, aplica la vigencia local…»); `img/E-015/comparacion-lista-para-enviar.png` junto a la pantalla 4; PNG de Edge en E-015; en el S21, `img/E-015/s21-lista-para-enviar.png` y el envío real como imagen a su propio chat, confirmado por Ignacio el 27 nov 2026.
- [x] 4.5 Agregar la pestaña «Cotizaciones», con filtros por estado y búsqueda por cliente o ramo. En «Cotizar», los borradores y «Por responder» con su número, como en la pantalla 1 de la dirección B. Además:
  - «Vencida» derivada;
  - «La hiciste tú» o «La hizo tu socia», con la fecha;
  - en «Mis precios», «Tus cotizaciones valen por N días», con 3 precargado;
  - «Por presupuesto» y «Ramo especial» siguen en «Muy pronto».
  - **Evidencia:** prueba de «Vencida» sin escritura, búsqueda de clientes sin acentos probada (`searchClients`), etiqueta de autoría probada (`authorLabel`) y capturas de las dos pestañas. El filtro de texto de «Cotizaciones» se verificó en el recorrido web de E-015, sin prueba automática.
- [x] 4.6 En «Flor o insumo», al guardar un precio nuevo o una desactivación, decir cuántos ramos cambiaron de precio.
  - **Evidencia:** prueba con un material ficticio usado por tres ramos.
- [x] 4.7 Agregar a la prueba de vocabulario las fuentes nuevas: `src/quote/*.ts` y los adaptadores de compartir y de hápticos. Revisar la guía de voz de los textos nuevos.
  - **Evidencia:** prueba de vocabulario en verde y su caso negativo.

## 5. Movimiento, hápticos y web (D-047)

- [x] 5.1 Cambiar el `Tap` del kit a Reanimated: transición CSS de `transform`, escala 0.97 en 120 ms con `cubic-bezier(0.23, 1, 0.32, 1)`, `hitSlop` y `pressRetentionOffset`. Además:
  - sin animación en − y +, pestañas ni pantallas;
  - avisos con entrada de 200 ms y salida de 150 ms;
  - la curva de salida ease-in del tema se reemplaza;
  - con «reducir movimiento», solo opacidad de 150 ms o menos.
  - **Evidencia:**
    - el veredicto «Approve» de `review-animations` sobre el diff, con su tabla de hallazgos;
    - la revisión en el S21 con la escala de animación a 10×, interrupción a medio toque y «reducir movimiento».
  - Cumplida (28 nov 2026): la revisión de movimiento de 8.1 (E-015) confirmó los números de la tarea y sus dos Minor se atendieron o registraron. En el S21, con el APK `076fcc1`, se grabó la pantalla al presionar una tarjeta del catálogo y se midió el ancho cuadro por cuadro: la tarjeta baja a 0.97 (de 475 a 461 px) en unos 100 ms (3 cuadros a 30 fps) y vuelve al soltar; con las animaciones de Android quitadas («reducir movimiento») no escala. A 10× la transición dura lo mismo: Reanimated usa su propio reloj y no sigue la escala de animación de Android, así que la revisión lenta se hizo cuadro por cuadro en el video.
- [x] 5.2 Crear el adaptador de hápticos (`platform/haptics.ts` sin efecto en web y `haptics.native.ts`):
  - tic de selección en − y +;
  - éxito al enviar y al aceptar;
  - en Android, la API que respeta la vibración al tocar, si 57.0.3 la expone.
  - **Evidencia:** prueba de que web no llama a hápticos y la nota del S21 de que coinciden con el cambio visual.
  - Cumplida (28 nov 2026): `platform/haptics.test.ts` (la web no llama a hápticos). En el S21, Ignacio sintió el tic en cada toque de − y + y la vibración de éxito al tocar «Ya la envié» y al confirmar «Ya aceptó» (APK `076fcc1`).
- [x] 5.3 Hacer que la web se sienta nativa:
  - en `public/index.html`: `viewport-fit=cover` e `interactive-widget=resizes-content`; `theme-color` `#7998B5` en lugar de `#7a3b5e`; `color-scheme: light`; `100dvh`;
  - CSS base: tap highlight, `text-size-adjust` y `overscroll-behavior`; `touch-action` y `user-select` solo en controles;
  - la búsqueda a 16 px;
  - `inputMode` en montos y teléfono.
  - **Evidencia:** la lista de síntomas de `mobile-native` con PASS o «necesita iPhone» por fila, probada en Chrome del S21 por `chrome://inspect`.
  - Cumplida (28 nov 2026): E-015, «La web en Chrome del Galaxy S21 (5.3)»: 10 PASS, 1 «necesita iPhone» (notch) y 1 no aplica, medidos por DevTools sobre USB.

## 6. Entorno de prueba y teléfono

- [x] 6.1 Desplegar el Worker y la web en las cuentas de prueba de Ignacio, con D1 y KV:
  - proyecto Firebase de prueba con dos cuentas ficticias en la lista permitida;
  - identificadores solo en `wrangler.deploy.jsonc`, ignorado;
  - variables por nombre;
  - Ignacio inicia sesión en `wrangler`, Firebase y EAS.
  - **Evidencia:**
    - la URL de salud y la versión desplegada;
    - el costo de USD 0 sin tarjeta;
    - el rollback probado a la versión anterior;
    - las pruebas negativas de vínculo contra el despliegue que siguen abiertas en D-041.
  - Cumplida (28 nov 2026): E-015, «Entorno ficticio desplegado» y «Vínculo de dispositivos contra QA (6.1)».
    - Web y Worker de QA con D1 y KV propios: /health 200, página, manifiesto y service worker 200, y pull sin sesión 401.
    - Rollback probado a la versión anterior.
    - Firebase en Spark (USD 0); Cloudflare en el plan gratuito sin tarjeta (E-009).
    - Negativos de vínculo: 7 PASS sin escrituras en D1 y 3 SKIP que siguen como gates de D-041.
    - Registro y borrado por las usuarias deshabilitados por Ignacio y confirmados en solo lectura.
- [x] 6.2 Preparar un catálogo de demostración ficticio:
  - 8 a 10 ramos con fotos generadas en ComfyUI;
  - flores e insumos con precios redondos;
  - cargado con «Cargar mi lista» y los botones de foto.

  Se versiona la lista ficticia; las fotos van como evidencia, sin nada de MACA.
  - **Evidencia:** el archivo ficticio, las capturas y la nota de origen de las fotos.
  - Cumplida (28 nov 2026): `docs/residencia/evidence/catalogo-demo-cotizador.md` con las ocho fotos y su origen; carga en QA por las pantallas reales, ocho de ocho precios iguales a los esperados (E-015, fila «Catálogo ficticio (6.2)»); capturas en la carpeta privada.
- [x] 6.3 Construir el APK de vista previa (perfil `preview` de `eas.json`, versión exacta):
  - alineación de 16 KB con `check-16kb-alignment.mjs`;
  - suite de contrato en SQLCipher en el teléfono (pendiente de E-012);
  - builds exactos capturados (debt-a8ae49a63472).
  - **Evidencia:** el id del build, la salida de la alineación y el resultado de la suite.
  - Cumplida (28 nov 2026) con un APK release compilado localmente con Gradle desde el mismo código y la misma configuración de vista previa (D-043, proporcional): EAS en la nube pide su propia sesión y secretos y no hace falta para el piloto, que instala el APK directo. Build `076fcc1` (SHA-256 que empieza en `8caf0587b9b2e7f7`), arm64; `check-16kb-alignment.mjs`: 20 bibliotecas compatibles; suite de contrato en el S21 con SQLCipher desde «Revisar que todo guarde bien»: «10 de 10 revisiones pasan».
- [x] 6.4 Probar en el S21 y con dos dispositivos (S21 y navegador):
  - un cambio aparece en el otro en unos 12 s; más de 20 s es defecto (CA-CAL-02);
  - cotizar sin conexión y enviar al volver (CA-CAL-01, parte de cotizar);
  - TalkBack en las pantallas nuevas y en las de #110;
  - prueba de pasillo de 3 minutos de Ignacio: precio en 2 o 3 toques y compartir en 2 más;
  - compartir a un chat real de WhatsApp de Ignacio;
  - CPU del pull y del push de una cotización en el entorno desplegado (10 ms como máximo).
  - **Evidencia:** registro con fecha, dispositivo, versión y resultado por prueba, sin datos personales.
  - Cumplida (27 y 28 nov 2026): E-015, «Galaxy S21»: dos dispositivos en 8.7 s y 1.0 s, sin conexión, compartir real como texto e imagen, toques medidos y accesibilidad. La accesibilidad se revisó en el árbol de accesibilidad del teléfono (lo que lee TalkBack) en las pantallas nuevas y en las de #110 (Catálogo, ramo, flores e insumos, Más); todos los controles dicen qué hacen. La prueba de pasillo con personas queda en la sesión con las floristas (plan 10). CPU: 3 y 4 ms (E-015).
- [x] 6.5 Correr los cinco casos de validación privados como cotizaciones, desde la carpeta privada (CA-COT-03).
  - **Evidencia:** «coincide» o «no coincide» por caso, y el caso de diagnóstico documentado, sin montos.

## 7. Documentación

- [x] 7.1 Escribir la evidencia E-015:
  - verdad visual: capturas de Cotizar, la cotización, «Lista para enviar», «Cotizaciones» y «Clientes» junto a las pantallas 1, 3 y 4 de la dirección B, con las diferencias justificadas;
  - toques medidos;
  - licencias de las dependencias nuevas;
  - seguridad de lo compartido y de los datos de clientes;
  - resultados de 6.1 a 6.5.
  - **Evidencia:** `docs/residencia/evidence/E-015-*.md` enlazada desde el índice de evidencias.
  - Cumplida (28 nov 2026): E-015 tiene «Verdad visual contra la dirección B», con la corrección de la cotización (`634e994`) y sus capturas del S21; toques medidos, licencias, seguridad de lo compartido y resultados de 6.1 a 6.5. Enlazada desde el índice de evidencias y desde `docs/residencia/README.md`.
- [x] 7.2 Actualizar:
  - el plan de experiencia: calendario y el plan 10 con el guion de la sesión de cinco cotizaciones desde un ramo;
  - el backlog, la historia y los índices;
  - las seis guías, revisadas en `residency-state-review.json`;
  - la lista «Revisar lo precargado» de la guía 02: vigencia de 3 días, anticipo en lo compartido, motivo obligatorio debajo del precio más bajo y cliente obligatorio para enviar.
  - **Evidencia:** `npm run residency:state:check` PASS (27 nov 2026). Además, la guía 02 tiene la sección «Revisar lo precargado» y el plan 10 el guion de cinco encargos con inicio y final iguales para la hoja y la app; las guías y el plan dejan de nombrar a las floristas.

## 8. Calidad y cierre

- [x] 8.1 Pedir una revisión adversarial independiente que incluya:
  - la parte técnica: diccionario, servidor, sincronización de cotizaciones y fuga en lo compartido;
  - la mirada de florista y las heurísticas de Nielsen;
  - la revisión de movimiento.

  Corregir sus Blockers y Majors y re-verificar solo esas correcciones (D-043).
  - **Evidencia:** la tabla de hallazgos y correcciones en E-015.
  - Cumplida (28 nov 2026): E-015, «Revisión adversarial independiente 8.1»: 0 Blockers, 3 Majors corregidos en `bd74d88`, Minors corregidos, aceptados o diferidos con su motivo, y 5 Questions registradas.
- [x] 8.2 Validar:
  - pruebas de shared, server y app, y tipos;
  - exportación web y OpenSpec estricto;
  - `residency:state:check`, sync, opsx y doctor;
  - la deuda capturada.

  Pasar el gate de archivo sin FAIL.
  - **Evidencia:** la salida de `npm run sdd:ready:archive -- --change build-quoter --run-local`.
  - Cumplida (28 nov 2026): shared 74, server 100 y app 178 más 3 de node, con tipos en verde; exportación web y OpenSpec estricto; residency:state:check, sync estable, opsx 34 PASS y doctor PASS; 270 enlaces relativos sin rotos; deuda capturada con 4 menores y 1 resuelta; el gate de archivo sin FAIL. Después, el gate de deuda de CI pausó el plan en 6 de 5 unidades: se corrigieron con pruebas la fecha de envío en el futuro y la cotización que no se puede abrir (flujo `build-quoter-remediation`), y el plan quedó en 4 de 5.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar y redactar el Purpose de la spec nueva `product-quoting`;
- commits por rutas explícitas;
- el PR que cierre el issue del change, #45, #47, #50, #51 y #53, con comentarios de avance en #46, #54 y #91;
- CI y merge.

Si el archivo no alcanza antes de la sesión, la sesión usa el build de la rama y el archivo se cierra el 3 de diciembre.
