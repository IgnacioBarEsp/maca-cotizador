# Presentaciones de compra · [#176](https://github.com/IgnacioBarEsp/maca-cotizador/issues/176)

## Decisión de Ignacio · 17 de diciembre de 2026

El HTML v1.17 es la única referencia visual. [A y B](../descartadas.md) quedan aplazadas. Se conservan los datos de compra al recorrer la ficha y la receta de [F-11](../ux/10-flujos.md) y la cotización desde la ficha de F-11b. No se incorpora otra interfaz. Las diferencias heredadas quedan registradas para su revisión.

## Qué se verifica

El insumo puede conservar opciones sin que la aplicación muestre un selector. Consumir dos unidades de diez a $100 cuesta $20. El precio pendiente bloquea la selección. Un cero explícito es válido. Cambiar la temporada respeta la compra elegida y deja intacto el documento de origen.

Solo datos sintéticos. La prueba física sigue pendiente. No se acredita paridad visual completa ni se habilita una precarga privada o una entrega al taller.

## Revisión de diseño

Comparación local de la ficha, administración y receta con el HTML, líneas 4415–4417, 4474, 4679–4681 y 6377. El precio unitario se muestra en la receta y el costo se modifica en la ficha. El archivo privado permanece fuera del repositorio.

La revisión independiente no encontró espacios nuevos sin función, patrones fuera de lugar, símbolos ambiguos ni ruptura de familia visual. No se añaden pantallas ni se cambia la composición. El número de unidades del control existente corresponde a la compra de la línea. El control existente de temporada reconoce la presentación de la receta. Los dos ajustes corrigen qué datos alimentan esos controles. Sin mediciones visuales nuevas de objetivos, contraste, radios, márgenes, anchos o texto ampliado. Prueba física aplazada.

Se detectaron cuatro Major en la revisión inicial. Conversión con las unidades de la compra base, pérdida del control de desborde, aviso de precio al omitir opciones en la vista previa e interruptor de temporada sin considerar la compra seleccionada. La revisión posterior comprueba las correcciones.

## Resultados de la revisión independiente

Las cuatro correcciones de diseño y cálculo se confirmaron en una segunda revisión. Caso de control con cinco unidades en la compra base y diez en la elegida. Dos unidades equivalen a 0.2 paquetes y cuestan 2,000 centavos en ambas medidas. Renombrar la ficha conserva las opciones omitidas y no anuncia variaciones de precio. Un desborde queda controlado. El interruptor reconoce la temporada de la compra elegida.

La revisión de código reprodujo un Major adicional en presupuesto. La prueba nueva de presupuesto falló con `InvalidPresentationError` ante un paquete pendiente. Tras la corrección el ramo válido sigue disponible. Se corrigieron los cuatro Minor sobre impacto de eliminar un color, opciones inactivas, disponibilidad en líneas provisionales y comprobación de importes y referencias en dos clientes. La revisión independiente confirmó el cierre de estos casos.

En [pruebas de la app](../../../product/app/src/catalog/repository.test.ts) se cubren la baja de color, el costo compartido, la compra específica, la edición parcial, el pendiente y el cero. En [cotización](../../../product/app/src/quote/repository.test.ts) se cubren el cambio de temporada en ambos sentidos y la instantánea de origen. La [prueba de presupuesto](../../../product/shared/test/budget.test.ts) conserva los ramos que sí tienen precio.
