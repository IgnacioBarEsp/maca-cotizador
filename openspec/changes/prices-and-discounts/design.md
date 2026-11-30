## Context

El taller es dueño de sus precios en `setting/global`. Catálogo aporta recetas y costos, Cotizar captura las referencias que usó y el Worker arbitra la sincronización entre teléfonos. La marca de promoción pertenece al precio del taller. Las pantallas 2 y 3 del prototipo v4 fijan la jerarquía visual. La decisión posterior de Ignacio en [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121) agrega «Forma de calcular». La [línea base](brownfield-baseline.md) registra la diferencia entre el código actual, D-012 y el alcance aprobado.

## Goals / Non-Goals

Explicar cómo cambia el precio y la ganancia de un ramo, conservar los dos valores de cada precio, propagar el modo a los teléfonos y conservar las cotizaciones históricas. Los límites de #135 y del Excel original están en la [propuesta](proposal.md).

## Decisions

### D1. Un modo para el taller, visible en Ajustes

La pantalla 2 termina con «Forma de calcular», debajo de «Agregar precio», con «Porcentajes actualizados» (`percentage`, por defecto) y «Porcentajes de antes (como en tu Excel)» (`independent`). La portada conserva costo → precio cuando hay un ramo y añade el modo junto a la base, por ejemplo «× 2.6 · porcentajes actualizados». Cada opción muestra, con el ramo del encabezado, cuánto costaría el primer precio que no es la base («Al 80 % · $416» y «Al 80 % · $360»), según la regla «Se entiende al verlo» del contrato visual. La selección actualiza la vista previa. Guardar confirma la edición de precios y modo en una sola operación local y sincronizable. Descartar repone los datos guardados. Los importes del otro teléfono cambian cuando recibe la operación. La nota de versión y la pantalla explican el aumento de 80/75 con los valores de la semilla y cómo volver al cálculo de antes.

Alternativas descartadas. El menú «⋯» ocultaría la elección. Una preferencia del teléfono permitiría cotizar el mismo ramo de dos maneras dentro del taller.

### D2. Dos entradas persistidas, una cuantización

Cada precio guarda `id`, `label`, `multiplier`, `isBase`, `percent` e `isPromo`. `multiplier` sigue siendo el factor propio y, en el precio principal, el factor base común. `percent` es texto decimal positivo en puntos porcentuales, con hasta 15 dígitos enteros y 16 decimales. `isPromo` es booleano, con valor inicial falso. El precio base se identifica por `isBase` y siempre representa el 100 % efectivo. Al reasignarlo se conserva el porcentaje almacenado de cada fila. El de la nueva base queda disponible si deja de ser principal.

| Precio | Porcentajes actualizados | Porcentajes de antes |
|---|---|---|
| Principal | Factor base guardado | El mismo factor base |
| Otro | `Rational(base) × Rational(percent) ÷ 100`, cuantizado a cuatro decimales, medio hacia arriba | Factor propio guardado |

Cada resolución del factor actualizado parte del porcentaje guardado. El factor derivado se cuantiza una vez y alimenta vista previa, cotizador, catálogo y snapshot. Ejemplo: con base 1.2345 y 90 %, el producto exacto 1.11105 se convierte en 1.1111. Al reabrir y al cambiar la base varias veces se conserva 90 %. El factor propio sigue disponible en su forma decimal original. Editar un precio existente cambia únicamente su entrada del modo activo. Editar la base cambia el factor compartido y recalcula las referencias derivadas. Un cambio de modo conserva ambos valores. Al crear un precio se captura el porcentaje de arranque y se proyecta una vez su factor propio con la base del momento. En el modo de antes, se admite también entrar el factor propio directamente, en cuyo caso el porcentaje inicial sale de la razón factor/base.

Se preservan 1–10 precios, IDs únicos, una sola base y el contrato positivo del multiplicador con hasta nueve dígitos enteros y cuatro decimales. Al editar la base, reasignarla o guardar un precio, se exige que los dos modos sigan siendo calculables. Un factor efectivo que se redondee a cero o exceda el límite se indica en la fila afectada y bloquea Guardar. Los porcentajes superiores a 100 se admiten si su factor es válido. Los controles cambian cinco puntos desde el valor actual, con entrada decimal para ajustar valores intermedios.

Después de resolver los factores, D-044 sigue rigiendo la valoración. Por separado se acumulan los costos exactos sujetos al factor (`C_f`) y a su propio precio (`C_p`). Cada referencia es `C_f × factor + C_p`. Solo se redondean al centavo el costo total y cada referencia. Ganancia mostrada = referencia en centavos menos costo mostrado en centavos. La pérdida activa «Queda debajo de tu costo» con texto y color.

Alternativas descartadas. Reconstruir el porcentaje desde el factor redondeado produciría deriva. Guardar el factor actualizado encima del factor propio impediría volver a los montos del Excel. Redondear en cada línea modificaría D-044.

### D3. Inicializar los precios existentes por nombre o proporción

El lector compartido normaliza los registros antiguos al cargar. Para la base inicial guarda 100. Para otra fila reconoce una etiqueta completa como «80 %» o «Al 80 %», sin distinguir mayúsculas y con coma o punto decimal. Conserva literalmente el nombre. Cuando la etiqueta carece de porcentaje válido, calcula `100 × multiplier ÷ base` con `Rational` y lo cuantiza medio hacia arriba a 16 decimales. Si un porcentaje de etiqueta desborda el rango o produce un factor efectivo inválido con la base existente, se usa la misma razón como respaldo. Los 16 decimales cubren el rango de factores existente y permiten recuperar el factor original a cuatro decimales para esa inicialización.

La semilla histórica × 2.6, × 1.8 y × 1.75 inicializa porcentajes 100, 80 y 75. Los factores actualizados quedan en 2.6, 2.08 y 1.95. Un precio «Clienta frecuente» con × 1.8 y base × 2.6 inicializa 69.2307692307692308 %. La inicialización de lectura es determinista y no genera una operación por sí sola. El primer guardado de precios persiste la configuración completa. El modo ausente se interpreta como actualizado. La vigencia y el anticipo pueden guardarse con su patch habitual antes o después de la inicialización. Hay migración lógica de JSON y cobertura de reinicio, sin nuevas tablas ni columnas.

Alternativa descartada. Inferir 69/67 para todas las filas conservaría los importes del Excel en el modo actualizado, a costa de incumplir los niveles 80/75 que Ignacio eligió.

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

### D6. Interacción en las pantallas 2 y 3

- El encabezado usa el primer ramo calculable del catálogo y su foto cuando existe. Muestra «Te cuesta $X × base = $Y, precio completo» y permite tocar el factor base. Si hay adicionales a su propio precio se muestran el costo al que se aplica el factor y el adicional por separado. Si el costo mostrado está redondeado y eso impide reproducir la igualdad con los números visibles, se indica que el cálculo es aproximado en pantalla. Sin un ramo calculable aparece «Tu costo × …» sin importes ficticios.
- Las filas muestran nombre, 100 % para la base, descuento o porcentaje en el modo actualizado y factor propio en el modo de antes. Cada fila muestra el precio y la ganancia cuando hay ramo calculable. Un precio con pérdida muestra también el aviso. Editar, quitar y elegir precio completo mantienen los límites e invariantes de la lista.
- «Agregar precio» abre la hoja inferior del prototipo, reutilizable al editar. Sugiere Temporada alta, San Valentín, Día de las Madres, Clienta frecuente y Eventos como texto tocable. Los controles de −5/+5 actualizan precio y ganancia al instante. Vibra una vez al pasar por 100, 90, 80, 75 o 50, respetando Preferencias y con respuesta visual siempre. En el modo de antes el control porcentual sirve para iniciar un precio nuevo y el campo «Tu costo ×» permite editar su factor propio.
- La marca «Es promoción de fecha especial» agrega un moño discreto e identificado en la fila. El texto de la hoja describe la marca interna. La referencia mínima sigue incluyendo todos los precios configurados y la marca por sí sola no altera montos ni motivos.
- Se aplican los objetivos táctiles, navegación por teclado, nombres accesibles, movimiento reducido y lenguaje de guardado del contrato visual. La pantalla sincronizada admite edición offline con cuenta vinculada y muestra cambios pendientes. Sin cuenta, la semilla y el modo se pueden consultar y la edición explica cómo vincularla.

Alternativas descartadas. Chips para los nombres compiten con la lectura de la fórmula. Una muestra fija no detectaría problemas del catálogo ni serviría para verificar una edición.

### D7. Comparación directa para la tesis

Trabajar sobre una copia privada de `COTIZADOR.xlsx`, en la pestaña principal validada en [E-013](../../../docs/residencia/evidence/E-013-calculation-validation-cases.md). Cargar el mismo ramo ficticio en la app y en la copia, con precios de paquete, unidades por paquete, cantidades y medidas iguales. Cotizar desde el ramo en la app en «Porcentajes de antes (como en tu Excel)». Abrir y recalcular la copia con un motor de hoja de cálculo. Usar costo exacto antes de multiplicar y comparación al centavo. En los casos básicos, omitir temporada y cargos externos a la hoja. Probar aparte, en la app, un adicional sin factor conforme a D-044.

1. Con los factores históricos × 2.6, × 1.8 y × 1.75, comparar costo y las tres referencias.
2. En el mismo ramo, comparar 100/90/60 con factores propios equivalentes a base × 2.6, × 2.34 y × 1.56 en ambos sistemas.
3. Repetir con base × 2.5 y los otros factores propios del caso 2. En una celda de prueba de la copia, calcular el precio completo con la variante `costo exacto + costo exacto × (2.5 − 1)`. Compararla con la referencia principal de la app, además de comparar costo y las otras referencias. La variante equivale a `costo exacto × 2.5` y usa el mismo redondeo final. El original se conserva intacto.

E-020 y el capítulo de resultados registran, con datos ficticios, configuración, fórmula, versiones, columnas Excel/app/diferencia por costo y referencia, y resultado. Una discrepancia es FAIL y se diagnostica con el método de E-013. Si la copia no está disponible, una réplica sintética sirve como prueba de cálculo y la comparación directa queda pendiente.

Alternativa descartada. Usar el modo actualizado como prueba de equivalencia alteraría deliberadamente las referencias 80/75. Una pestaña histórica con fórmulas defectuosas sirve para diagnóstico, como registra [E-007](../../../docs/residencia/evidence/E-007-maca-process-reconciliation.md).

### D8. Recuperación y evidencia

Ante una diferencia de cálculo usar «Porcentajes de antes» en v3 para recuperar los factores propios vigentes. Si la sincronización mutila datos, pausar escrituras de precios y usar un Worker de recuperación que mantenga el mínimo v3 y preserve el par y el outbox. Tomar un respaldo privado y ensayar la restauración del par y de pendientes con datos ficticios, incluyendo el caso de una escritura interrumpida. Si se necesita volver a v1/v2, hacerlo solo tras un ensayo de proyección controlada de `setting/global` a su forma anterior, respaldo del par v3 y reconciliación de las bandejas, sin reescribir cotizaciones congeladas. La vuelta a v3 usa el respaldo de precios y reconcilia cambios posteriores. Revertir solo el binario con el JSON v3 aún escrito dejaría la configuración fuera del diccionario anterior.

La entrega usa el SDK, almacenamiento y Worker actuales. La carga de mantenimiento se concentra en el lector dual, las pruebas de protocolo y el procedimiento de recuperación. No hay nuevos proveedores, costos de servicio, licencias ni plataformas.

## Risks / Trade-offs

- Aumento de 80/75 al entrar al nuevo modo por defecto. La nota de versión y la elección visible dan contexto y salida.
- Conflicto entre teléfonos o entre una operación antigua y una nueva. Revisión protegida, rechazo explícito y recuperación sin sobreescritura silenciosa.
- Deriva en los factores, o pérdida mostrada de un centavo por usar costos distintos. Aritmética racional, un factor efectivo común y ganancia calculada desde los centavos visibles.
- Una discrepancia del Excel puede ser de entrada, fórmula o recálculo. Se conservan los insumos sintéticos y el diagnóstico para replicar el caso.

## Migration Plan

1. Documentar el diccionario y el contrato v3. Ensayar con formas antiguas en D1, SQLite e IndexedDB, con outbox vacío y pendiente.
2. Coordinar el corte y activar el Worker v3 antes de distribuir la app. La app nueva acepta registros anteriores y materializa el modo y los datos nuevos al guardar. Verificar push/pull, pedidos y sincronización de dos teléfonos con la evidencia de D4.
3. Ensayar tanto el retorno al modo de antes como la recuperación técnica de D8. Registrar en E-020 la confirmación del titular de los datos y los resultados del ensayo antes del cierre.

## Open Questions

Resueltas el 29 de noviembre de 2026:

- **Ventana de actualización.** Ningún teléfono de MACA usa la app todavía. El corte se hace en QA: se despliega el Worker v3 y la app nueva se instala en el Galaxy S21 en la misma sesión. La ventana para los teléfonos de MACA se fija con el piloto.
- **Copia del libro.** Es `docs/Residencia documentos tal cual/Informacion proporcionada por la floreria/COTIZADOR.xlsx`, privada y sin versionar. La comparación se hace sobre una copia temporal fuera del repositorio; el original no se toca.
