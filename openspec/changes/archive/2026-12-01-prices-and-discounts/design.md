## Context

El taller es dueño de sus precios en `setting/global`. Catálogo aporta recetas y costos, Cotizar captura las referencias que usó y el Worker arbitra la sincronización entre teléfonos. La marca de promoción pertenece al precio del taller. Ignacio aprobó E1 (v3.5) para el acomodo y D2 (v3.4) para la selección el 30 de noviembre de 2026, en [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121). La [línea base](brownfield-baseline.md) registra la diferencia entre el código actual, D-012 y el alcance aprobado.

## Goals / Non-Goals

Explicar cómo cambia el precio y la ganancia de un ramo, conservar los dos valores de cada precio, propagar el modo a los teléfonos y conservar las cotizaciones históricas. Los límites de #135 y del Excel original están en la [propuesta](proposal.md).

## Decisions

### D1. Un factor propio por precio

- Las floristas nombran sus referencias por un nivel del precio completo. Los nombres antiguos 80 y 75 representan 69 y 67 por ciento redondeados según los factores de la hoja (D-012, E-013 e Ignacio, 30 de noviembre).
- En su Excel parten de un costo en pesos y lo multiplican por el factor propio de cada renglón: 2.60, 1.80 o 1.75.
- Al comparar un precio miran en cuánto lo venden y cuánto ganan. Al cambiarlo ajustan ese factor y ven ambos importes.

E1 muestra un ramo de demostración y su costo. El factor vive a la derecha de cada fila. La regla aparece con la selección. La app calcula con factores independientes y guarda independent en una edición explícita. El modo histórico, los porcentajes y la forma del par se conservan para leer datos y snapshots de v3. La adopción de E1 no escribe ajustes durante la lectura. Ignacio aprobó G1 y los nombres reales en v3.12. En la lista lo importante es la venta y la ganancia de cada precio; el alta queda al pie. En G1 lo importante es la venta y la ganancia calculadas, seguidas de la regla y del alta con contorno. La regla de porcentaje va de 50 a 100 y ofrece entrada entera. Al abrir la regla del completo, esta reemplaza la de porcentaje. Al cerrarla vuelve el porcentaje con su valor y foco. Las flechas ajustan la regla enfocada en web y Android. La consulta sigue los datos vigentes y el primer cambio de un factor o el alta abre el mismo borrador que usa la lista. El candidato y la acción muestran el mismo factor de dos a cuatro decimales. Una entrada inválida apaga el alta y restaura el último valor confirmado al salir.

### D2. Dos entradas persistidas, una cuantización

Cada precio guarda `id`, `label`, `multiplier`, `isBase`, `percent` e `isPromo`. `multiplier` sigue siendo el factor propio y, en el precio principal, el factor base común. `percent` es texto decimal positivo en puntos porcentuales, con hasta 15 dígitos enteros y 16 decimales. `isPromo` es booleano, con valor inicial falso. El precio base se identifica por `isBase` y siempre representa el 100 % efectivo. El factor base se ajusta desde la primera fila.

| Precio | Cálculo histórico v3 | Factores independientes de E1 |
|---|---|---|
| Principal | Factor base guardado | El mismo factor base |
| Otro | `Rational(base) × Rational(percent) ÷ 100`, cuantizado a cuatro decimales, medio hacia arriba | Factor propio guardado |

El resolvedor de porcentaje se conserva por compatibilidad con datos v3. En E1, renombrar, ajustar el factor o editar otra fila conserva el porcentaje de cada fila existente. Las filas nuevas inicializan el campo de compatibilidad a partir de su factor y la base.

Se preservan 1–10 precios, IDs únicos, una sola base y el contrato positivo del multiplicador con hasta nueve dígitos enteros y cuatro decimales. Al editar la base o guardar un precio, se exige que los dos modos sigan siendo calculables. Un factor efectivo que se redondee a cero o exceda el límite se indica en la fila afectada y bloquea Guardar. Los porcentajes superiores a 100 se admiten si su factor es válido. La regla acota las nuevas capturas entre 1.00 y 5.00 en pasos de 0.05.

Después de resolver los factores, D-044 sigue rigiendo la valoración. Por separado se acumulan los costos exactos sujetos al factor (`C_f`) y a su propio precio (`C_p`). Cada referencia es `C_f × factor + C_p`. Solo se redondean al centavo el costo total y cada referencia. Ganancia mostrada = referencia en centavos menos costo mostrado en centavos. La pérdida se muestra con «pierdes» y color.

Alternativas descartadas. Reconstruir el porcentaje desde el factor redondeado produciría deriva. Guardar el factor actualizado encima del factor propio impediría volver a los montos del Excel. Redondear en cada línea modificaría D-044.

### D3. Inicializar los precios existentes según su proporción real

El lector compartido normaliza los registros antiguos al cargar. Para la base inicial guarda 100. Para toda fila calcula `100 × multiplier ÷ base` con `Rational` y lo cuantiza medio hacia arriba a 16 decimales. Si el nombre secundario es solo un porcentaje, lo expresa como «Al N %» con la razón redondeada al entero más cercano. Los nombres libres y los que causarían una colisión se conservan. La lectura conserva IDs, orden, factores y montos. Los 16 decimales cubren el rango de factores existente y permiten recuperar el factor original a cuatro decimales para esa inicialización.

La semilla histórica × 2.6, × 1.8 y × 1.75 se muestra como «Al 100 %», «Al 69 %» y «Al 67 %». Un precio «Clienta frecuente» con × 1.8 y base × 2.6 inicializa 69.2307692307692308 %. En un par v3, los IDs sembrados f80/f75 con su etiqueta original y su porcentaje nominal identifican las etiquetas históricas. La app proyecta solo sus nombres sobre la lista final. La inicialización de lectura es determinista y no genera una operación por sí sola. El primer guardado de precios persiste la configuración completa. La app usa los factores independientes al leer cualquier registro y preserva en almacenamiento el modo anterior hasta una edición explícita. La vigencia y el anticipo pueden guardarse con su patch habitual antes o después de la inicialización. Hay migración lógica de JSON y cobertura de reinicio, sin nuevas tablas ni columnas.


### D4. Contrato de sincronización y compatibilidad

- `setting/global.pricingMode` es un enum compartido. El diccionario acepta la forma antigua completa sin el campo y la forma explícita con el modo y los nuevos campos por precio. El Worker y el dispositivo validan el registro resultante. Una operación que toque precios contiene modo y lista completos y guarda ambos en la misma revisión. Un patch de reglas de cotización mantiene los campos de precios.
- Los escritores de precios usan la revisión vista (`baseRevision`) o encadenan una operación propia ya aceptada (`prevOpId`), con la guarda transaccional de revisión existente. Una edición concurrente conserva el registro canónico y deja la propuesta local recuperable para revisar y reaplicar. Reintentar un `opId` aplicado devuelve duplicado sin otra escritura. Se comprueba que una operación de modo sola no sustituya una lista editada en el otro teléfono.
- Se introduce el sobre de sincronización v3 para push y pull, manteniendo las rutas actuales y las operaciones de pedidos. El corte despliega primero el Worker v3. Tras activarlo, v1/v2 reciben HTTP 426 `protocol_unsupported` con `minProtocolVersion: 3` antes de aplicar operaciones o entregar registros. La app anterior pasa a `update_required` por su ruta existente y conserva la bandeja local, incluso si un push de pedidos v2 reintenta primero como v1. La app nueva también conserva su bandeja si contacta al Worker anterior y recibe 426.
- Al actualizar la app, las capturas pendientes ajenas a precios conservan sus IDs y se envían en v3. Las operaciones de precios heredadas que ya fueron aplicadas se reconcilian por su `opId`. Si aún no se aplicaron, quedan recuperables para que la florista las revise con la configuración vigente. El Worker rechaza si llega en el sobre v3 una escritura heredada pendiente que reemplazaría la lista o una escritura de precios sin el par completo. La recuperación usa una operación nueva y la revisión actual.
- Probar la app anterior leyendo v1 y guardando al llegar al corte, en ambos sentidos. App anterior → Worker v3: rechazo sin mutación, luego actualización sin perder la captura. App v3 → Worker v3 → app anterior: el intento de pull queda bloqueado, el intento de guardar tampoco altera el porcentaje, el factor, la marca ni el modo, y la app actualizada puede leerlos. Añadir app v3 → Worker anterior, v3 con pedidos pendientes, dos teléfonos v3 y un reintento tras perder el ACK.

Alternativas descartadas. Tolerar claves nuevas dentro del JSON permite leerlas, pero la app anterior las elimina al guardar. Fusionar automáticamente por ID exigiría inferir intenciones de alta, renombre y borrado y seguiría dejando que la app vieja cotice con el cálculo equivocado. La barrera global tiene el costo de pausar la sincronización de la app anterior hasta que se actualice.

### D5. Borradores con procedencia del modo

Las cotizaciones nuevas y «Hacer otra versión» capturan referencias con los factores efectivos vigentes. Se guarda el modo en `pricingMode` opcional dentro de la referencia base del snapshot (primera referencia). Ausencia equivale a `independent` para las referencias históricas. Las ediciones ordinarias preservan la procedencia. Los avisos comparan modo e IDs, nombres, base y factores efectivos, incluso si cambiar de modo produce montos iguales. Cambiar solo el valor inactivo o la marca promocional no dispara un aviso de cambio de precio.

«Usar los precios de hoy» conserva su alcance actual: actualiza materiales aplicando la opción de temporada del borrador, referencias, costo y factor efectivo. El importe sugerido sigue la nueva base si el borrador venía usando la sugerencia automática. Si era manual, se conserva junto con su motivo y se ofrece la nueva sugerencia. Las cotizaciones enviadas, aceptadas, rechazadas y canceladas con snapshot congelado se leen con sus valores guardados. El Worker valida las cifras contra el snapshot y mantiene el rechazo de mutaciones a una cotización congelada.

Alternativas descartadas. Recalcular en silencio cambiaría borradores negociados. Inferir el modo por el importe fallaría cuando ambos modos dan las mismas referencias. La marca vive en ajustes hasta que #135 defina su captura y uso de cara a la clienta.

### D6. Interacción E1

- Se muestra la foto del primer ramo calculable y «Ramo de demostración · te cuesta $X». Los adicionales conservan su precio en la valoración.
- La base es la primera fila y permanece en la lista. Cada fila muestra nombre, venta, ganancia o pérdida y «costo ×» con el factor en dos decimales.
- Seleccionar resalta una fila y muestra abajo una regla. El nombre seleccionado puede editarse. Mantener presionado selecciona y enfoca el nombre. La regla recorre 1.00–5.00 de 0.05 en 0.05, con acciones accesibles, flechas y vibración opcional.
- «+» selecciona y enfoca un nombre vacío, con el factor inicial del renglón anterior. El borrador vacío sale al dejarlo. Quitar una fila secundaria permite deshacer. La promoción existente lleva un moño.
- La edición conserva el par visto. Una actualización concurrente bloquea el guardado. Bloquear el teléfono oculta el borrador. Cambiar de pestaña o abrir Cuenta lo conserva.

### D7. Comparación directa para la tesis

Trabajar sobre una copia privada de `COTIZADOR.xlsx`, en la pestaña principal validada en [E-013](../../../docs/residencia/evidence/E-013-calculation-validation-cases.md). Cargar el mismo ramo ficticio en la app y en la copia, con precios de paquete, unidades por paquete, cantidades y medidas iguales. Cotizar desde el ramo en la app en «Como en tu Excel». Abrir y recalcular la copia con un motor de hoja de cálculo. Usar costo exacto antes de multiplicar y comparación al centavo. En los casos básicos, omitir temporada y cargos externos a la hoja. Probar aparte, en la app, un adicional sin factor conforme a D-044.

1. Con los factores históricos × 2.6, × 1.8 y × 1.75, comparar costo y las tres referencias.
2. En el mismo ramo, comparar 100/90/60 con factores propios equivalentes a base × 2.6, × 2.34 y × 1.56 en ambos sistemas.
3. Repetir con base × 2.5 y los otros factores propios del caso 2. En una celda de prueba de la copia, calcular el precio completo con la variante `costo exacto + costo exacto × (2.5 − 1)`. Compararla con la referencia principal de la app, además de comparar costo y las otras referencias. La variante equivale a `costo exacto × 2.5` y usa el mismo redondeo final. El original se conserva intacto.

E-020 y el capítulo de resultados registran, con datos ficticios, configuración, fórmula, versiones, columnas Excel/app/diferencia por costo y referencia, y resultado. Una discrepancia es FAIL y se diagnostica con el método de E-013. Si la copia no está disponible, una réplica sintética sirve como prueba de cálculo y la comparación directa queda pendiente.

Alternativa descartada. Usar el modo actualizado como prueba de equivalencia alteraría deliberadamente las referencias 80/75. Una pestaña histórica con fórmulas defectuosas sirve para diagnóstico, como registra [E-007](../../../docs/residencia/evidence/E-007-maca-process-reconciliation.md).

### D8. Recuperación y evidencia

Ante una diferencia de cálculo, cotejar los factores propios y la versión de la app. Si la sincronización mutila datos, pausar escrituras de precios y usar un Worker de recuperación que mantenga el mínimo v3 y preserve el par y el outbox. Tomar un respaldo privado y ensayar la restauración del par y de pendientes con datos ficticios, incluyendo el caso de una escritura interrumpida. Si se necesita volver a v1/v2, hacerlo solo tras un ensayo de proyección controlada de `setting/global` a su forma anterior, respaldo del par v3 y reconciliación de las bandejas, sin reescribir cotizaciones congeladas. La vuelta a v3 usa el respaldo de precios y reconcilia cambios posteriores. Si cambia la época, cada operación pendiente de precios se coteja con sus recibos del Worker restaurado antes de ofrecerla como propuesta. Los conflictos se revisan con el par restaurado. Un rechazo conserva el parche, su identificador y el motivo original. Revertir solo el binario con el JSON v3 aún escrito dejaría la configuración fuera del diccionario anterior.

La entrega usa el SDK, almacenamiento y Worker actuales. La carga de mantenimiento se concentra en el lector dual, las pruebas de protocolo y el procedimiento de recuperación. No hay nuevos proveedores, costos de servicio, licencias ni plataformas.

## Risks / Trade-offs

- Conflicto entre teléfonos o entre una operación antigua y una nueva. Revisión protegida, rechazo explícito y recuperación sin sobreescritura silenciosa.
- Deriva en los factores, o pérdida mostrada de un centavo por usar costos distintos. Aritmética racional, un factor efectivo común y ganancia calculada desde los centavos visibles.
- Una discrepancia del Excel puede ser de entrada, fórmula o recálculo. Se conservan los insumos sintéticos y el diagnóstico para replicar el caso.

## Migration Plan

1. Documentar el diccionario y el contrato v3. Ensayar con formas antiguas en D1, SQLite e IndexedDB, con outbox vacío y pendiente.
2. Coordinar el corte y activar el Worker v3 antes de distribuir la app. La app nueva acepta registros anteriores y materializa el modo y los datos nuevos al guardar. Verificar push/pull, pedidos y sincronización de dos teléfonos con la evidencia de D4.
3. Ensayar la reversión y la recuperación técnica de D8. Registrar en E-020 la confirmación del titular de los datos y los resultados del ensayo antes del cierre.

## Open Questions

Resueltas el 29 de noviembre de 2026:

- **Ventana de actualización.** Ningún teléfono de MACA usa la app todavía. El corte se hace en QA: se despliega el Worker v3 y la app nueva se instala en el Galaxy S21 en la misma sesión. La ventana para los teléfonos de MACA se fija con el piloto.
- **Copia del libro.** Es `docs/Residencia documentos tal cual/Informacion proporcionada por la floreria/COTIZADOR.xlsx`, privada y sin versionar. La comparación se hace sobre una copia temporal fuera del repositorio; el original no se toca.
