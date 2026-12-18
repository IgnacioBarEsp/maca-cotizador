# Motivo de precio opcional · #494

17 de diciembre de 2026 · [#494](https://github.com/IgnacioBarEsp/maca-cotizador/issues/494) · [D-013 y D-044](../03-decisions.md) · [Diferencias](../descartadas.md).

## Decisión y alcance

Se elimina la obligación que tenían las pruebas de #482 y #488 y que heredaban #490 y #492. La etiqueta de la vista P-93 ya era «Motivo del ajuste (opcional)». Se conserva esa vista, el cálculo exacto, la advertencia de costo y la separación de datos que mantiene el texto del ajuste fuera de la versión para la clienta. La política afecta a las opciones de cotización en memoria. No se modificaron pagos, anticipos, productos publicados ni registros de taller.

## Escenarios

- Con costo de 100 y referencia mínima de 175 se admitió un precio escrito de 170 sin motivo y se mantuvo la señal de descuento.
- Una línea sin recargo de cuatro tercios de centavo mostró aviso al cobrar un centavo, sin bloquear la revisión ni calcular un multiplicador efectivo.
- La prueba de precio bajo costo conservó el aviso y permitió preparar la versión con el motivo vacío.
- Los descuentos y promociones conservaron los centavos con motivo opcional y las notas escritas permanecieron privadas.
- La segunda opción aceptó una rebaja sin motivo, mientras que un precio cero o un evento obsoleto impidieron continuar.

## Verificación y hallazgos

Antes de corregir el motor fallaron diez pruebas en dominio y una en aplicación frente al nuevo contrato. La comprobación de privacidad busca el valor introducido dentro de la versión preparada. El texto sí se recupera en el borrador privado. Se rechazaron importes nulos, negativos, parciales y motivos excesivos.

La revisión detectó un aviso perdido por comparar solo centavos redondeados. Se reprodujo con una compra sintética de dos centavos por tres unidades, usando dos. La prueba falló antes de comparar el costo exacto sin factor y pasó después. Se corrigieron también el requisito contradictorio del modelo de datos, un comentario y las exclusiones de la propuesta. Los escenarios de cobertura anteriores sobre obligatoriedad pasan a citar esta verificación.

Reversión por PR sobre el cambio de política y sus pruebas. Mantener fuera de activación el adaptador si no cumple la regla. Los registros previos no se transforman.

## Cierre

Segunda revisión independiente sin hallazgos pendientes. PASS en 55 casos directos del dominio y 20 del editor, 531 pruebas del dominio, 2056 de aplicación y 63 de scripts. Tipos conformes en aplicación y dominio. Preparación 13/13, constructor 62/62, Project OS conforme en dos ejecuciones y OpenSpec estricto 44/44 antes de archivo. Doctor 14 PASS, 2 WARN por árbol de trabajo y deuda de GitHub, 13 SKIP. Git normaliza finales de línea. Se actualizaron cinco referencias de cobertura sin añadir escenarios.
