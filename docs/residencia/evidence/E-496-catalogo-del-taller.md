# Cotizar con los registros del taller · #496

17 de diciembre de 2026 · [#496](https://github.com/IgnacioBarEsp/maca-cotizador/issues/496) · [Editor](E-490-editor-catalogo.md) · [Precios](E-494-motivo-opcional.md).

## Límite de acceso

El anfitrión autorizado proporciona los registros de un solo almacén y la revisión del catálogo. Los registros locales no acreditan la pertenencia al taller por sí solos. El [adaptador](../../../product/app/src/quote/workshopCatalog117.ts) valida las entidades pertinentes antes de usar el lector de catálogo. Así evita recurrir a precios de muestra si falta la configuración. Las ventas se filtran por taller y entran separadas del catálogo. El anfitrión sigue siendo responsable de calcular el seguimiento y obtener las ventas autorizadas.

El anfitrión conserva por referencia la instancia presentada y genera otra al cambiar de sesión, taller o contenido. El objeto exterior y sus datos inmediatos están congelados. Las colecciones internas se tratan como solo lectura. Las acciones se validan de nuevo antes de abrir el editor. No se cambian pantallas o rutas ni se escriben datos.

## Escenarios sintéticos

- El catálogo cargó los modelos activos con las reglas y presentaciones del taller, sin autor, notas administrativas ni claves de fotos.
- La opción grande elegida por presupuesto llegó al editor con costo 800 y precio 1500 en centavos, y la apertura directa del tamaño base produjo 400 y 1040.
- Se rechazaron el catálogo anterior, otra sesión, un precio alterado, tamaños repetidos, una compra sin precio y la ausencia de ajustes del taller.
- Una venta de otro taller quedó excluida y los cambios posteriores en los registros originales no alteraron la presentación ni la oferta.

La apertura desde cero conservó el presupuesto con la receta vacía. La revisión detectó dos puntos menores. Se reforzó la comparación del mapa de compras después de cambiar su origen y se documentó la sustitución de la instancia, protegiendo sus identificadores contra cambios en el mismo objeto. La segunda revisión confirmó las correcciones. La prueba de tipos inicial detectó un estrechamiento incorrecto de registros y una referencia de prueba ausente en la copia de laboratorio. Se corrigió la lectura y se repuso la referencia de pruebas desde el repositorio.

## Verificación

PASS en 10 pruebas focales y tipos en el laboratorio y el árbol de integración. Se ejecutaron 2068 pruebas de aplicación, 63 de scripts y 531 de dominio, todas conformes. Preparación 13/13, constructor 62/62, Project OS dos veces conforme y OpenSpec estricto 44/44 antes del archivo. Doctor 14 PASS, 2 WARN por cambios locales y deuda de GitHub, 13 SKIP. Git normaliza finales de línea. La reversión retira el adaptador y sus pruebas por PR sin tocar el almacén.
