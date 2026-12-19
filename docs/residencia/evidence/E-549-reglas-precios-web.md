# Reglas y precios · #549

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/549) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ramos y detalles](E-545-ramos-detalles-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-114. Reglas y precios web v1.17: réplica del HTML v1.17, elegida por Ignacio (v1.17 único diseño). |
| Huecos | El ejemplo con un ramo del taller abre arriba y las acciones quedan al pie. |
| Alcance | Se editan anticipo, días, turnos, zonas, hora límite, liquidación, referencias y plazo de retiro. |
| Símbolo | Los controles nativos de casilla e interruptor conservan su forma con texto junto a ellos. |
| Familia | Se conservan papel, tipografía, enlaces y contraste del HTML aprobado. |

F-22. Referencias del HTML `rules`, `advance`, `days`, `turns`, `zones`, `cut`, `settle`, `factors`, `autoNames`, `retain`, `discard` y `save`. Más › «Reglas y precios» abre la pantalla con los valores guardados del registro `setting`; editar los campos actualiza el ejemplo, «Probar con 2.6, 1.8 y 1.75» llena las tres filas sin guardar y «Descartar cambios» pide confirmación antes de volver a la revisión leída.

## Resultado

- La pantalla muestra el ejemplo con un ramo del taller, el anticipo, los turnos, las zonas, las referencias y el plazo con los valores guardados.
- Se rechazaron anticipo fuera de 0 a 100, hora fuera de 0 a 23, días no enteros, turnos y zonas vacíos o repetidos sin importar mayúsculas, acentos ni espacios («Ya existe un turno con ese nombre.» / «Ya existe una zona con ese nombre.») y factores no mayores que cero sin guardar nada.
- Descartar cambios pide confirmación y devuelve los campos a la revisión leída sin escribir.
- La fila con multiplicador 2.6 muestra +160 %, «Multiplica el costo por» 2.6 y «Con $100 de costo, cobras $260 antes de extras.»
- Probar con 2.6, 1.8 y 1.75 llena las tres filas sin cambiar el registro hasta Guardar reglas.
- Ante una revisión obsoleta se vuelve a leer, se reaplican las operaciones de fila de turnos y zonas y solo se pregunta si el mismo valor escalar cambió a otro distinto.
- Quitar un turno usado por pedidos lo apaga conservando horas y días y sus pedidos siguen apuntando a él; agregar otro no lo toma como renombre.
- Una cotización enviada conserva su factor efectivo y su precio final tras guardar precios nuevos.
- Una sesión revocada o sin membresía no escribe y conserva en pantalla los valores editados.
- Bajar los días de retiro abre una confirmación que dice de cuánto a cuánto y avisa que los datos vencidos se borran y no se recuperan; nada se escribe hasta confirmar.
- Subir los días de retiro guarda el valor sin pedir confirmación.
- Cada turno y cada zona es una fila con su id; los nombres repetidos se rechazan sin importar mayúsculas, acentos ni espacios y una etiqueta con coma no se parte.
- El porcentaje de cada precio de referencia se muestra aunque el nombre sea personalizado.
- Al volver con cambios sin guardar se confirma con «Descartar cambios» o «Seguir editando»; al guardar aparece «Reglas guardadas» visible junto a Guardar, anunciada una sola vez por la región `role=status`, y nunca junto a un conflicto ni a un error.
- Tras un conflicto se relee el `setting` vigente sin perder el borrador local: solo el campo que choca queda con la pregunta «Conservar la otra / Usar la mía» y «El tuyo: …» junto al campo, y los demás campos editados siguen con su valor; las preguntas de entrega de turnos y zonas se responden mediante `answerDeliveryQuestion`, van junto a su fila y bloquean Guardar con su causa mientras estén abiertas.
- Guardar escribe los escalares y, si cambiaron turnos o zonas, una segunda escritura de filas por id: si la primera entra y la segunda choca, el estado intermedio vale y la pregunta aparece solo para la segunda. Los precios se rebasan campo por campo por factor, de modo que una promoción cambiada en otro teléfono y un factor cambiado aquí se conservan. Quitar un turno o una zona muestra un aviso con «Deshacer» que devuelve la fila con su costo sugerido.

El ejemplo con ramo usa el primer ramo activo con costo del catálogo y el multiplicador base en edición, sin escribir. El guardado reutiliza `buildRulesScalarPatch117` para los campos escalares del `setting` con `baseRevision` y las operaciones de fila de `delivery.ts` a través de `saveDeliveryOps` y `DELIVERY_OPS_META`, conserva la fila base, los identificadores, las promociones y los precios extra. En la integración web editan una administradora o una colaboradora con el permiso de catálogo («Editar catálogo, precios y reglas»); sin permiso, la pantalla queda en solo lectura con la causa escrita. El aviso de retiro conserva «Cada día se borran los datos de entrega que hayan cumplido ese plazo. No se pueden recuperar.» según `descartadas.md`.

Vuelta 7: revisión independiente con 2 Major y 4 Minor corregidos (referencias de precios al conservar la otra tras otro rebase, foco en el aviso de error, aviso de fila sin nombre, estado solo para lectores de pantalla, caducidad de la pregunta de precios cuando la fila ajena ya coincide y actualización de spec y evidencia).

Vuelta 8: re-revisión independiente con 1 Major y 5 Minor. El Major (la confirmación de guardado solo existía para lectores de pantalla) quedó corregido con una línea visible junto a Guardar y su prueba. Minors anotados para después: errores que no mueven el foco al responder una pregunta o al cambiar el plazo en otro teléfono, una fila ajena de precios que desaparece sin aviso, `patch.factors` como JSON completo y la relectura tras una excepción al guardar.

## Control

Validación por campo con los bordes del dominio, filas con id, confirmación del plazo, ejemplo, rebase del borrador con tres campos editados y choque de uno, y deshacer una zona con su costo sugerido en `product/app/src/order/rules117.test.ts`; lectura, guardado, dos sesiones con revisión obsoleta, conflicto del mismo escalar, cotización enviada y sesión no vigente en `product/app/src/order/rulesStore117.test.ts`; pantalla, porcentaje con nombre personalizado, un solo `role=status`, filas, solo lectura, pregunta del campo en conflicto con «El tuyo: 60 %» y aviso de Deshacer de zona en `product/app/src/ui/rules117.web.test.ts`; y la primera escritura escalar aceptada con la segunda de filas en conflicto en `product/server/test/delivery.test.ts`. El contrato de flujos declara F-22, la pantalla `Rules117` y las acciones guardadas de P-114; la galería registra P-114 y la decisión estructural de filas con id para que dos teléfonos no se pisen, y la cobertura enlaza los doce escenarios. Revisiones independientes de código y diseño en ocho vueltas; la comprobación final quedó en 0 Blocker y 0 Major. Recorrido web 549-web-2 de `test-workshop-quote-117.mjs` con fechas, adicionales, ventas, compras, reserva y preferencias: Edge 1366 × 850 PASS, WebKit 390 × 844 PASS y WebKit con texto al 200 % PASS. El verde #166534 de «Reglas guardadas» es el del estado del HTML v1.17 de esta pantalla.

## Recuperación

Si hay que revertir la edición web, desactivar el destino de Reglas y precios en Más y conservar la pantalla de lectura y el registro `setting` existente. Lo guardado sigue siendo válido para la app y el servidor y se restaura con otra escritura sobre la revisión vigente; no hay migración que deshacer. Ver [límites](../descartadas.md).
