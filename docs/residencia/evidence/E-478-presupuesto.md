# Presupuesto por tamaño · #478

17 de diciembre de 2026 · [#478](https://github.com/IgnacioBarEsp/maca-cotizador/issues/478) · [base de #48](../../../product/shared/src/domain/budget.ts) · [tamaño y costo de #474](E-474-flor-tamano.md) · [referencias](../../../product/shared/src/domain/pricing.ts).

## Reglas de la versión elegida

La referencia para el importe sugerido es la primera regla ordinaria del taller. El mínimo es la menor de las referencias ordinarias de cada tamaño. En el HTML, la regla contiene tres valores regulares. En la aplicación también hay promociones. Incluirlas sin haberlas seleccionado cambiaría qué ramos se pueden ofrecer y rebajaría el mínimo. Se conserva la exclusión de promociones automáticas de #48.

Con presupuesto suficiente se muestra el menor importe entre la referencia y el presupuesto. Los resultados se ordenan de mayor a menor sugerencia y los empates siguen el catálogo. El recorrido anterior mantiene el orden por distancia al precio base. Si ningún tamaño cabe, la diferencia en pantalla es la cantidad que falta para llegar al mínimo. Al abrir se conserva la referencia ordinaria hasta ajustar la receta o fijar otro precio. Las dos diferencias pueden ser distintas.

Un ramo con un insumo pendiente en cualquiera de sus tamaños no se ofrece. La lectura se repite tras corregir el insumo o cambiar la temporada. Para el último precio solo se considera una opción aceptada de una venta del mismo taller, ramo y tamaño. Se excluyen regalos y anulaciones. Los nombres pueden cambiar sin romper la correspondencia.

Esta entrega verifica la lectura pura con entradas sintéticas. El historial recibido debe proceder del taller autorizado. La consulta no autoriza acceso al almacenamiento ni crea presupuestos. No prueba aún la pantalla, la conexión a pedidos guardados o la distribución.

## Escenarios y revisión

[Pruebas del lector](../../../product/shared/test/budget117.test.ts) y [cálculo](../../../product/shared/src/domain/budget117.ts).

- Al alcanzar el mínimo se ofrecen todos los tamaños que caben, en orden descendente de sugerencia y en orden de catálogo al empatar.
- Sin coincidencias se devuelven como máximo tres tamaños por mínimo ascendente, con la diferencia al mínimo y la referencia normal para el editor.
- Un costo pendiente o una cantidad fuera del contrato en un solo tamaño retira el ramo entero hasta que se corrija.
- El historial conserva la venta aceptada más reciente de ese taller, ramo y tamaño, sin regalos, anulaciones ni opciones sin aceptar.

La primera propuesta recorría el historial por cada tamaño. El lector final crea un índice con dos claves distintas para ramo y tamaño. Una clave vacía no identifica un tamaño base. Los empates en la fecha conservan la primera entrada válida. Las entradas y las demás cotizaciones permanecen intactas.

En revisión independiente se encontraron dos fallos importantes. Con un costo sintético de un centavo, un factor regular menor que la unidad puede dar un mínimo de cero. Si el primer precio ordinario es positivo y alcanza el presupuesto, el mínimo redondeado sigue siendo válido. El segundo caso era una variante heredada que producía diez cifras enteras al multiplicar su cantidad. El editor no puede abrirla. [La lectura común](../../../product/shared/src/domain/bouquet-size117.ts) comprueba ahora el máximo de nueve cifras enteras y siete decimales que exige el [contrato de cotización](../../../openspec/specs/product-quoting/spec.md). La regresión verifica el rechazo al superar ese límite y la recuperación al volver al intervalo. Se añadió el caso de igualdad al mínimo cuando el primer factor ordinario es distinto del marcado como base.

En laboratorio pasaron los 15 casos específicos y 458 de dominio, con tipos correctos. En la segunda revisión independiente no quedaron hallazgos. Los primeros fallos de pruebas distinguieron el tamaño Normal que aporta el adaptador, las cantidades fraccionarias permitidas y el orden esperado al recuperar un tamaño grande. Se comprobaron ambos tamaños por identidad e importe.

## Cierre local

Se verificó la igualdad de los tres archivos respecto al laboratorio por resumen criptográfico. En la rama pasaron de nuevo las 15 pruebas directas, las 458 del dominio, las 2007 de la aplicación y las 63 de scripts. Tipos correctos en ambos paquetes. Preparación 13/13, constructor 62/62, OpenSpec estricto 44/44 y dos ejecuciones conformes de Project OS. Doctor 14 PASS, 2 WARN por cambios locales y comprobación de deuda en GitHub, 13 SKIP. Sin dependencias añadidas ni datos privados. Se revisó la normalización de finales de línea en Windows.

Se puede retirar el nuevo lector por PR sin tocar el lector distribuido de #48. Conservar el control del intervalo de cantidad en la lectura de #474. La consulta con insumos corregidos recupera ambos tamaños sin mutar el historial. Se verificó la ruta previa en la regresión de aplicación.
