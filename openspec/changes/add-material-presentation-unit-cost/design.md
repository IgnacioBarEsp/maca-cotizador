# Diseño

## Decisión

Reglas puras en `shared`, sin almacenamiento ni pantalla.

- La presentación es una compra: `unitsPerPackage` entero ≥ 1 y `packagePriceCents` entero ≥ 0 (cero es válido). `seasonPriceCents` opcional.
- `purchaseFor(material, presentationId?, useSeason)` devuelve precio y unidades. Sin ID devuelve la compra base con la misma regla de temporada de siempre; así un insumo sin presentaciones no cambia.
- Un ID inexistente lanza `MissingPresentationError` y una presentación con unidades o precio inválidos lanza `InvalidPresentationError`. Nunca se cae en silencio a la compra base, porque eso cambiaría el costo sin aviso.
- Una presentación desactivada no se ofrece (`selectablePresentations`) pero sigue calculando las recetas que la usan. Renombrar no cambia el ID.
- El costo sigue el motor actual: `lineCost` multiplica cantidad por precio y divide entre unidades con `Rational`; el redondeo a centavos ocurre una vez, mitad hacia arriba. `unitCostCents` es solo para mostrar.

## Límite conocido

`linesFromModel` (`quote.ts`) rehace cada línea con `lineFromMaterial`, que usa la compra base. Si una receta eligiera una presentación, la ficha del ramo y la cotización diferirían. Por eso el diccionario (`isRecipeLine`) rechaza un `presentationId` no nulo en la receta sincronizada hasta que las tareas 2.2 y 2.3 persistan las presentaciones y las lleven a la instantánea de la cotización (salida «b» de la revisión adversarial). Se eligió esta salida y no unificar ya la cotización porque las presentaciones aún no se guardan en el insumo: un ID sincronizado terminaría siempre en `MissingPresentationError`, y la cotización necesitaría además guardar la presentación en su instantánea, revisar `staleLines` y `refreshLines`, y validar esos campos en el diccionario, todo fuera de este corte.

`unitsPerPackage` de una presentación usa el mismo tope que el insumo en el diccionario: de 1 a 100 000.

## Decisiones de deriva

- El bloque readiness de #176 describe el issue completo (`material-presentations-in-recipes`, superficies ui, backend-api y data-migration-sync). Este corte usa otro nombre de change y solo `data-migration-sync` (sin persistencia) y `documentation`; queda anotado en el cuerpo del issue.

## Pendiente

- Editor A, receta B, persistencia en diccionario y sincronización, Worker e instantánea de la cotización.

## Rollback

Revertir el PR. No hay datos ni esquema.
