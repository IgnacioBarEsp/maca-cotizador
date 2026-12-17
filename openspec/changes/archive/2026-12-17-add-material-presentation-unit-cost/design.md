# Diseño

## Decisión

Reglas de dominio y validación de los campos sincronizados en `shared`.

- La presentación es una compra: `unitsPerPackage` entero ≥ 1 y `packagePriceCents` entero ≥ 0 o nulo si está pendiente (cero es válido). `seasonPriceCents` opcional.
- `purchaseFor(material, presentationId?, useSeason)` devuelve precio y unidades. Sin ID devuelve la compra base con la misma regla de temporada de siempre; así un insumo sin presentaciones no cambia.
- Un ID inexistente (por ejemplo, llegado por sincronización desde otro teléfono) no rompe la ficha ni la cotización: la línea usa la compra base del material y queda marcada con `presentationMissing`, para que la interfaz pueda avisarlo; la ficha y la cotización siguen dando el mismo costo. Una presentación con unidades o precio inválidos lanza `InvalidPresentationError`, y el diccionario ya impide guardarla.
- Una presentación desactivada no se ofrece (`selectablePresentations`) pero sigue calculando las recetas que la usan. Renombrar no cambia el ID.
- El costo sigue el motor actual: `lineCost` multiplica cantidad por precio y divide entre unidades con `Rational`; el redondeo a centavos ocurre una vez, mitad hacia arriba. `unitCostCents` es solo para mostrar.

## Persistencia y cotización

- El diccionario admite `presentations` como una lista JSON opcional con identificadores únicos, etiqueta y estado activo. Comparte el tope de 100 000 unidades con la compra base. Una receta puede llevar un identificador no vacío. La ausencia y el valor nulo siguen indicando la compra base; `purchaseFor` comprueba que la referencia exista en el insumo.
- La ficha y la cotización usan `purchaseFor`. La instantánea conserva el identificador elegido, el precio, las unidades y la información de temporada. Si desaparece la presentación, el borrador queda desactualizado y la actualización conserva la última compra registrada.
- El Worker valida altas y ediciones con `validateRecord` de `shared` y almacena los campos como texto JSON en `records.fields`. Los campos opcionales son compatibles con las filas existentes de D1, por lo que no se requiere migración.

## Alcance vigente y reversión

El contrato abarca documentación, datos y API. La aplicación conserva las referencias en los borradores y las elimina al sustituir el insumo. Los identificadores son estables. Una compra sin color específico admite colores al mismo costo. Si tiene un color propio exige coincidencia. Un precio pendiente no participa en cálculos ni en selecciones nuevas. La temporada corresponde a la compra elegida. Las cotizaciones guardadas retienen sus importes.

Ignacio aplazó [A y B](../../../../docs/residencia/descartadas.md). Se toma v1.17 como referencia visual única. Sin controles, estilos ni recorridos nuevos.

Antes de escribir campos nuevos deben ser compatibles el Worker y todos los lectores. Si hay pérdida de referencias o diferencias de costo, detener escrituras, respaldar registros y colas y comprobar ambos formatos. Revertir el PR solo si los registros son compatibles con la versión destino. En otro caso restaurar el último par compatible. Sin migrar D1.

## Integridad del cálculo en memoria · 17 de diciembre

Separar la compra usada para el cálculo provisional de la identidad solicitada en la receta. Conservar la marca y el importe mientras falte la referencia. Si la presentación llega, la línea requiere revisión incluso a igual precio. Solo una actualización expresa crea una línea nueva. No mutar la instantánea de origen ni inferir un ID perdido en registros antiguos. Los centavos se redondean una vez y se comprueba el rango antes de devolver un número.

Revertir las correcciones de dominio conjuntamente con sus pruebas si alteran la compra base o los importes históricos. Mantener bloqueada la carga y conservar las instantáneas y colas. No hay escritura de recuperación en este corte. Antes de cualquier alta, probar persistencia, compatibilidad del Worker y reintentos en ambos dispositivos.

El ayudante de consumo rechaza cantidades negativas incluso cuando el redondeo produciría cero centavos. La marca opcional de referencia ausente se valida como verdadera cuando está presente.
