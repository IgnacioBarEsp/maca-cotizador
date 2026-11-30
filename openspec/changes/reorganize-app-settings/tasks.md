Issue de origen: [#126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126). **Closes:** #126. **Advances:** [#134](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134), porque crea la pestaña Clientes.

Cada tarea se marca solo cuando su evidencia existe. La evidencia vive en `docs/residencia/evidence/E-019-reorganize-app-settings.md`.

## 0. Preparación

- [x] 0.1 Verificar la Historia Original, la Enriquecida y el bloque `project-os-readiness:pre-propose` de #126 en el proyecto Residencia MACA 2026.
  - **Evidencia:** `npm run sdd:ready:propose -- --issue 126` con 13 PASS y 0 FAIL, registrado en E-019.
- [x] 0.2 Registrar la línea base de pruebas de `product/app` y `product/shared` en la rama antes de tocar código.
  - **Evidencia:** las cifras de `npm test` en E-019.

## 1. Barra de 5 pestañas y rutas

- [x] 1.1 Cambiar `Tab` en `Root.tsx` a `cotizar | pedidos | clientes | catalogo | ajustes`, con las etiquetas Cotizar, Pedidos, Clientes, Catálogo y Ajustes. Agregar en `art.tsx` íconos de trazo fino para Clientes y Ajustes, sin círculos ni squircles.
  - **Evidencia:** prueba del modelo de pestañas (orden, etiquetas y ninguna pestaña vacía) en PASS.
- [x] 1.2 Rutas:
  - la barra de marca abre Ajustes → «Tu cuenta y este teléfono» (reemplaza `moreOpen`);
  - los avisos siguen abriendo el pedido en Pedidos;
  - una cotización abierta desde una ficha regresa a «Clientes»;
  - el gesto de regresar de Android funciona en cada pestaña.
  - **Evidencia:** pruebas de rutas en PASS y prueba en el S21 en E-019.
- [x] 1.3 Llevar `ClientsScreen` a la pestaña Clientes como raíz, sin `BackBar` a «Más», con la función actual intacta.
  - **Evidencia:** las pruebas existentes de clientes siguen en PASS.

## 2. Ajustes

- [x] 2.1 Reemplazar `MoreScreen.tsx` por `AjustesScreen.tsx`, en el estilo 1B del prototipo v4:
  - un detalle de listón dorado y filas con el nombre, el dato a la derecha y una línea como máximo;
  - Precios y descuentos lleva `× {base}` y `{costo} de costo → {precio}` con el primer ramo calculable del catálogo, o solo `Tu costo × {base}` si no hay ninguno;
  - Reglas de tus cotizaciones lleva la vigencia y el anticipo;
  - Preferencias lleva el resumen de sus 3 interruptores;
  - Tu cuenta y este teléfono lleva el estado de guardado;
  - Ayuda.
  - **Evidencia:** pruebas de los datos de cada fila (con y sin ramo calculable) en PASS.
- [x] 2.2 Renombrar «Mis precios» a «Precios y descuentos» en `SettingsScreen.tsx` (título y regreso «Ajustes»), en `deviceNotices.ts` y en el aviso de borrador de `QuoteFlow.tsx`. Sacar de esa pantalla la vigencia y el anticipo.
  - **Evidencia:** pruebas de precios y del aviso de borrador en PASS.
- [x] 2.3 Crear «Reglas de tus cotizaciones», que guarda la vigencia y el anticipo en el mismo registro `setting`, con la misma validación.
  - **Evidencia:** prueba de que una cotización nueva usa el anticipo cambiado, en PASS.
- [x] 2.4 Renombrar «Este teléfono y tu cuenta» a «Tu cuenta y este teléfono» (en `DeviceScreen.tsx`, `useSession.ts` y `kit.tsx`) y mover la ayuda técnica a la pantalla «Ayuda».
  - **Evidencia:** pruebas de cuenta en PASS. `vocabulary.test.ts` falla si vuelven «Más», «Mis precios» o «Este teléfono y tu cuenta».

## 3. Catálogo con «Cargar desde Excel»

- [x] 3.1 Agregar a `CatalogScreen.tsx` el menú «⋯» con la acción de agregar y «Cargar desde Excel».
  - **Evidencia:** prueba de que el menú ofrece la carga y de que Ajustes no la ofrece, en PASS.
- [x] 3.2 Pasar `ImportScreen.tsx` a 3 pasos (elegir archivo, revisar el plan y cargar) con el listón de Pedidos como progreso. Regresa a Catálogo con el aviso del resultado.
  - **Evidencia:** las pruebas existentes de carga siguen en PASS, más una prueba de los pasos.

## 4. Preferencias en este teléfono

- [x] 4.1 Crear `platform/preferences.ts` (web, `localStorage`) y `preferences.native.ts` (`expo-secure-store`) con vibración, avisos y movimiento. Los valores por defecto conservan el comportamiento de hoy.
  - **Evidencia:** pruebas de lectura, escritura, valores por defecto y que se conservan al reiniciar, en PASS.
- [x] 4.2 Hacer que la app obedezca las preferencias:
  - `useReducedMotion()` devuelve verdadero si el teléfono lo pide **o** si la preferencia es «Reducido»;
  - `selectionTick` y `successHaptic` no vibran si la vibración está apagada;
  - apagar los avisos cancela los programados con el controlador existente.
  - **Evidencia:** pruebas de cada caso en PASS.
- [x] 4.3 Crear la pantalla «Preferencias» con los 3 interruptores en filas tranquilas, sin tarjetas.
  - **Evidencia:** prueba de que cambiar una preferencia no agrega nada a la bandeja de sincronización, en PASS.

## 5. Contrato visual y anti-slop

- [x] 5.1 Escribir en `docs/residencia/ux/07-contrato-visual.md`:
  - el orden aprobado de la app;
  - las reglas anti-slop: los 20 indicadores con su regla para MACA, dorado como acento, tokens sólidos y divisores solo en listas de 4 filas o más;
  - la referencia al prototipo v4.
  - **Evidencia:** el documento a dos enlaces o menos del README, con la revisión de enlaces en E-019.
- [x] 5.2 Ampliar `designContract.test.ts` para las pantallas reorganizadas. Falla con `textTransform: 'uppercase'`, `type.eyebrow` o `type.label`, `rgba(`, `letterSpacing` negativo o títulos con punto final.
  - **Evidencia:** la prueba en PASS, y una prueba negativa que demuestra que falla.

## 6. Evidencia, revisión y cierre

- [x] 6.1 Capturas en el Galaxy S21 y en Edge a 360 px, con datos ficticios, frente a las pantallas 1, 7 y 12 del prototipo v4: Ajustes, Preferencias, Catálogo con «⋯», Reglas de tus cotizaciones, Clientes como pestaña y la barra de 5 pestañas.
  - **Evidencia:** la comparación lado a lado en E-019.
- [x] 6.2 Pruebas completas de `product/app` y `product/shared`, más `typecheck` y `openspec:validate` estricto.
  - **Evidencia:** cifras en E-019, sin pruebas perdidas respecto a 0.2.
- [x] 6.3 Revisión adversarial independiente, con 0 Blocker y 0 Major abiertos.
  - **Evidencia:** `docs/residencia/evidence/E-019-revision-adversarial.md`.
- [x] 6.4 Escribir `readiness.json`, correr `npm run sdd:ready:archive -- --change reorganize-app-settings --run-local` y archivar. Después de archivar:
  - actualizar el Purpose de `product-maintenance`, que nombra «Mis precios»;
  - corregir los enlaces archivados;
  - normalizar CRLF y volver a sincronizar `state.json`.
  - **Evidencia:** [readiness.json](readiness.json), [revisión del estado de las guías](residency-state-review.json) y evaluación de deuda `clean` (`.project-os/debt/assessments/reorganize-app-settings.json`). El gate de archivo pasa con `--run-local`; los pasos posteriores al archivo van en el mismo PR y el CI lo confirma.
