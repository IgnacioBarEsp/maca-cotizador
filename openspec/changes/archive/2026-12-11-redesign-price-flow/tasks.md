# Tareas de redesign-price-flow (#241)

## 1. Implementación

- [x] 1.1 Registrar la línea base, el delta de `product-quoting` y el diseño P-03 A con los ajustes de la ronda 2.
- [x] 1.2 Mostrar los precios de la regla y el costo bajo el precio final, con check en el elegido, sin divisores y sin «Precio de lista».
- [x] 1.3 Volver «Precios de temporada» un interruptor y poner «Quitar» en cada línea con «Deshacer» en su lugar.
- [x] 1.4 Aplicar al registro de flujos, 10 Flujos y la galería las ediciones listadas en el [diseño](design.md#ediciones-compartidas-pendientes), después de fusionar P-02 (#238). Aplicadas sobre `a68ae5a`; el contrato de flujos pasa.

## 2. Evidencia

- [x] 2.1 Ejecutar Vitest y TypeScript. App: 629 de 629 pruebas en 56 archivos con main y 1.4 aplicados (antes 613 de 614, con el contrato de flujos pendiente). TypeScript sin errores.
- [x] 2.2 Ejecutar en Edge el recorrido del editor y el de P-03 con datos ficticios, a 360 × 800 y a 320 × 640 con el texto al 200 %. Toques medidos: 6 en el caso usual y 15 en el largo. Cero errores y avisos de consola. Evidencia en [diseño](design.md#evidencia-local).
- [x] 2.3 Ejecutar OpenSpec estricto: `openspec validate redesign-price-flow --strict` válido. El gate de archivo queda para el cierre.
- [x] 2.4 Completar la revisión adversarial de código y diseño desde un contexto limpio: 0 Blocker y 1 Major, corregido en `8d88fa2`; Minor 4 y 5 aceptados ([E-051](../../../../docs/residencia/evidence/E-051-price-flow-p03-archive.md)).
- [x] 2.5 Ensayar el rollback en una copia aislada de la base `a68ae5a` (622 pruebas en 56 archivos). TalkBack y el texto al 200 % en el Galaxy S21 quedan en SKIP para el lote de APK, según E-037 y E-039.
