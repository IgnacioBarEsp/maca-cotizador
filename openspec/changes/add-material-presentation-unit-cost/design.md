# Diseño

## Decisión

Reglas de dominio y validación de los campos sincronizados en `shared`.

- La presentación es una compra: `unitsPerPackage` entero ≥ 1 y `packagePriceCents` entero ≥ 0 (cero es válido). `seasonPriceCents` opcional.
- `purchaseFor(material, presentationId?, useSeason)` devuelve precio y unidades. Sin ID devuelve la compra base con la misma regla de temporada de siempre; así un insumo sin presentaciones no cambia.
- Un ID inexistente (por ejemplo, llegado por sincronización desde otro teléfono) no rompe la ficha ni la cotización: la línea usa la compra base del material y queda marcada con `presentationMissing`, para que la interfaz pueda avisarlo; la ficha y la cotización siguen dando el mismo costo. Una presentación con unidades o precio inválidos lanza `InvalidPresentationError`, y el diccionario ya impide guardarla.
- Una presentación desactivada no se ofrece (`selectablePresentations`) pero sigue calculando las recetas que la usan. Renombrar no cambia el ID.
- El costo sigue el motor actual: `lineCost` multiplica cantidad por precio y divide entre unidades con `Rational`; el redondeo a centavos ocurre una vez, mitad hacia arriba. `unitCostCents` es solo para mostrar.

## Persistencia y cotización

- El diccionario admite `presentations` como una lista JSON opcional con identificadores únicos, etiqueta y estado activo. Comparte el tope de 100 000 unidades con la compra base. Una receta puede llevar un identificador no vacío. La ausencia y el valor nulo siguen indicando la compra base; `purchaseFor` comprueba que la referencia exista en el insumo.
- La ficha y la cotización usan `purchaseFor`. La instantánea conserva el identificador elegido, el precio, las unidades y la información de temporada. Si desaparece la presentación, el borrador queda desactualizado y la actualización conserva la última compra registrada.
- El Worker valida altas y ediciones con `validateRecord` de `shared` y almacena los campos como texto JSON en `records.fields`. Los campos opcionales son compatibles con las filas existentes de D1, por lo que no se requiere migración.

## Decisiones de deriva

- El bloque readiness de #176 describe el issue completo (`material-presentations-in-recipes`, superficies ui, backend-api y data-migration-sync). La propuesta, el TLDR y el expediente local de readiness describen el corte inicial de cálculo. CX-176P extiende el contrato de datos que consume el Worker; el expediente de cierre debe reflejar esta extensión antes del archivo.

## Pendiente

- Editor A, receta B e integración en la app, incluida la lectura de `presentations` desde los registros del catálogo y el uso de su precio al alternar temporada.

## Orden de despliegue

El diccionario compartido cambia (`presentations` en el insumo, `presentationId` en la receta, `isRecipeLine` acepta ids) y el Worker acepta los campos por ese diccionario; no hay migración de D1. Un teléfono o un Worker con la versión anterior rechazan `presentations` (`bad_fields:presentations:desconocido`). Ninguna pantalla escribe esos campos hasta la tarea 2.1, así que desplegar Worker y teléfonos en cualquier orden es seguro. Un id de presentación colgante no rompe: el dominio usa la compra base y marca la línea con `presentationMissing`.

## Rollback

Revertir el PR antes de habilitar escrituras con los campos nuevos (la versión anterior rechaza `presentations`). Si ya hay registros que los usan, detener esas escrituras y respaldar los datos antes de volver a un diccionario que los rechaza.

## Integridad del cálculo en memoria · 17 de diciembre

Separar la compra usada para el cálculo provisional de la identidad solicitada en la receta. Conservar la marca y el importe mientras falte la referencia. Si la presentación llega, la línea requiere revisión incluso a igual precio. Solo una actualización expresa crea una línea nueva. No mutar la instantánea de origen ni inferir un ID perdido en registros antiguos. Los centavos se redondean una vez y se comprueba el rango antes de devolver un número.

Revertir las correcciones de dominio conjuntamente con sus pruebas si alteran la compra base o los importes históricos. Mantener bloqueada la carga y conservar las instantáneas y colas. No hay escritura de recuperación en este corte. Antes de cualquier alta, probar persistencia, compatibilidad del Worker y reintentos en ambos dispositivos.

El ayudante de consumo rechaza cantidades negativas incluso cuando el redondeo produciría cero centavos. La validación del diccionario en la línea base acepta el campo opcional de marca sin restringir su tipo. Revisar ese contrato junto con la compatibilidad del Worker antes del archivo.

## Superficies pendientes

El diccionario de la rama principal participa en el contrato del Worker. Se añade la superficie `backend-api` para exigir la evidencia de compatibilidad y operación en el cierre de #176. Este corte no cambia rutas, permisos ni D1. La interfaz de A y B requiere declarar `ui` y registrar la elección antes de implementarla.
