# E-606 · Elegir una presentación al añadir un insumo

20 de diciembre de 2026 · [#606](https://github.com/IgnacioBarEsp/maca-cotizador/issues/606) · [P-123](../ux/11-galeria.md) · [F-02, F-11 y F-20](../ux/10-flujos.md)

Ignacio eligió **A · Desplegar en la lista**. La comparación local `presentaciones-v117-variantes-360x800.png` contiene tres vistas de 360 × 800 con valores ficticios. En A se conserva la búsqueda y la flor se expande junto a su nombre. En B la misma hoja muestra un segundo paso. C añade una confirmación. A y B requieren dos toques desde los resultados, C tres. Las capturas son bocetos, con medición de implementación y de texto ampliado todavía por ejecutar.

| Revisión visual | Elección y criterio |
| --- | --- |
| Elegido por Ignacio | P-123, variante A. Desplegar bajo el insumo en la hoja v1.17 vigente. |
| Huecos | Las presentaciones salen junto al insumo y cada costo queda junto a su presentación. |
| Alcance | La expansión ocurre dentro del selector que ya se abrió. No se apila otra hoja. La ficha de catálogo mantiene su estructura y controles. |
| Símbolo | La flecha de la fila expandible indica apertura o cierre. Las presentaciones tienen nombre y costo en texto. No se cambia el componente de iconos. |
| Familia | Reusar tinta y papel de v1.17, sus fuentes y filas accesibles. Validar objetivos de 48 px, ancho de 360, foco, uso de teclado y 200 %. |

## Recorrido

Desde la receta de un ramo o cotización, abrir el selector, buscar, pulsar el insumo y elegir la presentación en su expansión. Con una sola presentación activa y con costo se añade en un toque desde resultados. Si faltan costos, se indican sin convertirlos a cero. Cerrar devuelve el foco y deja la receta igual. El renglón muestra el costo y el nombre de presentación. Quitar el renglón se revierte con Deshacer.

Editar una presentación se hace en la ficha del insumo. El pegado desde Excel agrupa por la columna Insumo y permite revisar antes de aplicar. Compras y existencias distinguen el ID de presentación. Los renglones históricos siguen usando sus importes congelados.

Unir dos fichas requiere una vista previa de recetas y existencias afectadas, confirmación, registro de equivalencias y recuperación. Un saldo antiguo ambiguo se asigna una sola vez con confirmación. La Papelera restaura una presentación por su ID dentro del material, y recupera fichas completas siguiendo el contrato de #555. Los pedidos y las cotizaciones enviadas no se reescriben.

## Entrega

Contrato compatible #607, selector y ficha en fase de integración, y adopción/stock/recuperación dentro de #606. Mantener visibles las fases en sus issues. Probar Edge en PC y WebKit móvil antes de habilitar. Ignacio difirió el iPhone físico. Ver [evidencia del selector integrado](E-608-selector-presentaciones-web.md). Ensayar sincronización, respaldo y reversión con datos ficticios. El HTML v1.17 conserva su rol de referencia; los prototipos del usuario se mantienen en su espacio separado.
