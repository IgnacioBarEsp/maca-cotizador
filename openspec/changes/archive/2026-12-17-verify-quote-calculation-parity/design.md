## Context

El dominio compartido es dueño de las cantidades y del redondeo. El pedido proyecta una versión ya elegida. La coordinación de alternativas queda en la capa que llama al dominio.

## Goals / Non-Goals

Caracterizar sin sustituir funciones ni definir descuentos, anticipos o venta efectiva. El resultado de esta suite no demuestra que la interfaz elija bien, que un folio esté reservado o que el servidor acepte una transición.

## Decisions

Una prueba sobre funciones públicas conserva la implementación real. Duplicar el algoritmo en un simulador haría posible repetir su mismo error. No se añaden bibliotecas, licencias, mantenimiento de servicios ni dependencia de un proveedor de cálculo.

| Tamaño | Unidades de U | Paquetes de P | Costo sujeto a factor | Costo total | Referencia | Manual | Factor efectivo |
|---|---|---|---|---|---|---|---|
| A | 1.25 | 0.375 | 14753/24 | 830 | 1690 | 1555 | 2.1799 |
| B | 1.875 | 0.5625 | 14753/16 | 1137 | 2428 | 2222 | 2.1766 |

Todo importe es sintético y está en centavos. U cuesta 1001 por tres unidades y P cuesta 527 por paquete. En A se suman 5005/12 y 1581/8. B multiplica las cantidades por 1.5. El ajuste fijo de 215 entra después del tamaño y del factor 2.4, de modo que las referencias exactas son 1690.3 y 2427.95. El factor manual divide el precio final menos 215 entre el costo sujeto a factor.

**Tira del recorrido de referencia.** Cotizar abre la receta. Elegir tamaño sobre el ramo crea una opción. Fijar precio conserva ese importe. Consultar A tras aceptar B cambia la vista. Apartar recibe la instantánea de B. La prueba empieza en la receta y termina en la proyección explícita. No se modifican acciones ni registros de navegación. No hay conteo nuevo de toques ni movimientos de dinero.

## Risks / Trade-offs

Redondear 14753/24 antes del factor produce 1691. Probar además referencia alterada, precio ausente y cero. Distinguir aceptación de consulta con instantáneas diferentes. Ante divergencia guardar el fallo y revisar la regla. El cambio se revierte retirando prueba y delta sin migrar datos.

Los siguientes cambios deberán identificar taller, propuesta, versión inmutable y opción aceptada por claves estables. Una reserva de folio idempotente se vinculará una sola vez sin reutilizar números. El manifiesto público tendrá revisión base, campos permitidos y medios autorizados, vista previa con el mismo renderizador, confirmación y reversión que respete retiradas. Estas son restricciones de diseño para cambios posteriores. La presente prueba no las acredita.
