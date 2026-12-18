# Descuentos y promociones · #514

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/514) · [Decisiones](../03-decisions.md) · [Diferencias](../descartadas.md) · [Mis cotizaciones](E-512-retomar-cotizaciones.md).

## Contraste previo

El HTML v1.17 aprobado muestra el motivo como opcional al escribir directamente el precio. La acción Aplicar descuento exige un importe positivo menor que el precio y un motivo. Una promoción vigente se calcula sobre el precio normal y escribe su propio motivo. La validación de revisión del HTML distingue la marca de descuento del precio libre y comprueba ambas opciones. El primer contraste de #494 no recogió esta distinción.

Se conservan las reglas de D-013 y D-044 para el lector de precios, el guardado, la recuperación de versiones y las excepciones de pagos. En el recorrido v1.17 se restringen el gesto de descuento y la revisión para compartir. Una propuesta privada guardada puede requerir completar un motivo antes de revisarla para el cliente. No se transmite ese texto.

El gesto se valida contra la revisión vigente de una propuesta completa. La promoción requiere fechas del calendario local y un identificador único. El cálculo usa fracciones exactas y redondea una sola vez a centavos. No se crea ninguna campaña y la ruta permanece fuera de activación.

## Resultados

- Una rebaja de 41 centavos deja 999 sobre 1040 y 459 sobre un precio manual de 500. La otra opción conserva 1040.
- Una promoción del 6,25 % sobre la primera referencia regular de 1040 centavos deja 975. El 3,125 % deja 1008 después del redondeo.
- Se rechazan importes incompletos, fechas vencidas, identificadores repetidos y gestos antiguos incluso si se repite el número de revisión.
- El borrador con un motivo vacío se guarda y se recupera, pero la revisión comprueba también la opción inactiva. Reponer el motivo desbloquea la revisión. El precio libre sigue disponible sin motivo.
- El importe fijo de 999 centavos sobrevive al cambio de cantidad y la proyección no contiene el motivo privado.

Se contrastaron los resultados por separado en centavos. Dos unidades a 200 con factor 2,6 dan 1040. Al restar una octava parte quedan 910. Al restar 1/16 quedan 975. Al restar 1/32 quedan 1007,5. La fracción de medio centavo sube a 1008.

## Revisión independiente

La primera revisión planteó que guardar en la misma sesión podía permitir un gesto antiguo al volver la revisión a cero. La prueba negó esa hipótesis antes de cambiar el cálculo. El [lector](../../../product/app/src/quote/readEditor117.ts) ya exige la misma referencia de ámbito mediante [sameCatalog117](../../../product/app/src/quote/openEditor117.ts). El revisor retiró el hallazgo. Se mantiene el caso de regresión.

Se reprodujo la oferta de una promoción cuyo motivo compuesto rebasaba 500 unidades UTF-16. Ahora se excluye de la lista y del gesto. Un nombre de 488 unidades cabe con el prefijo y uno de 489 se rechaza. Ampliada también la comprobación de recuperación en una nueva sesión, con el precio y origen de la opción inactiva, el bloqueo al borrar el motivo y la revisión posterior sin filtrarlo. La segunda revisión cerró los hallazgos.

## Controles y reversión

[Pruebas de descuento](../../../product/app/src/quote/discount117.test.ts) con datos sintéticos. Pasaron 13 casos específicos, 45 dirigidos, 2154 de la aplicación, 63 scripts, 540 de dominio y 62 del constructor. Tipos correctos. Preparación 13/13, OpenSpec estricto 43/43 y dos comprobaciones estables de Project OS. Doctor 14 PASS, 2 WARN por el árbol de trabajo y la deuda de GitHub, 13 SKIP. Git normaliza finales de línea.

Ante una regresión, retirar por PR el [módulo de descuento](../../../product/app/src/quote/discount117.ts) y sus pruebas, conservar el lector, el escritor y la recuperación anteriores, y repetir los casos del editor. No cambia el esquema ni se migra información del taller. La conexión visual se tramita en [#516](https://github.com/IgnacioBarEsp/maca-cotizador/issues/516).
