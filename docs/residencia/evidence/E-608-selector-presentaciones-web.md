# E-608 · Selector A y ficha web de presentaciones

[#608](https://github.com/IgnacioBarEsp/maca-cotizador/issues/608) · [Variante A, P-123](E-606-eleccion-presentaciones-web.md) · F-02, F-11 y F-20.

## Evidencia local de integración

- `vitest run src/quote src/catalog src/flows src/ui/vocabulary.test.ts` · 796 pruebas correctas en la revisión integrada del selector, ficha y Excel. Incluye añadir dos presentaciones de un insumo, cantidad por identidad, rechazo de elección atrasada, muestra sin costo distinguida de costo pendiente, unidad visible y monto con una mezcla de costos.
- Excel conserva la compra Actual cuando materializa la ficha. Pruebas de reimportar, rechazar un cambio de unidad y deshacer con un valor serializable. El precio de temporada se conserva por unidad al cambiar el tamaño de paquete y respeta la vigencia sin recotizar cotizaciones antiguas.
- OpenSpec estricto · 46 elementos correctos. OPSX local y sincronía del constructor correctos. La cobertura de aceptación general se mantiene en 499 de 1103 escenarios antes de vincular este cierre.
- El ensayo privado arranca con catálogo y cuenta ficticios en Edge Windows y WebKit. Solo escucha por loopback. Los recorridos finales, teclado, escala de 200 % y la prueba física en iPhone requieren las evidencias de cierre.

## Límites de activación

[#611](https://github.com/IgnacioBarEsp/maca-cotizador/issues/611) protege escrituras entre equipos. [#609](https://github.com/IgnacioBarEsp/maca-cotizador/issues/609) integra unión, saldos y Papelera. [#614](https://github.com/IgnacioBarEsp/maca-cotizador/issues/614) incorpora la vista «Por separado». [#615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615) prepara el corte de lectores y el respaldo.

Si hay que revertir la interacción, conservar el lector compatible, cerrar escrituras del contrato nuevo y comprobar que las cotizaciones enviadas y los pedidos apartados conservan sus snapshots. Las capturas del taller se generan solo con datos ficticios.
