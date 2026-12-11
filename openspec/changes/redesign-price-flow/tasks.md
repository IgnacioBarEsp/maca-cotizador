# Tareas de redesign-price-flow (#241)

## 1. Implementación

- [x] 1.1 Registrar la línea base, el delta de `product-quoting` y el diseño P-03 A con los ajustes de la ronda 2.
- [x] 1.2 Mostrar los precios de la regla y el costo bajo el precio final, con check en el elegido, sin divisores y sin «Precio de lista».
- [x] 1.3 Volver «Precios de temporada» un interruptor y poner «Quitar» en cada línea con «Deshacer» en su lugar.
- [ ] 1.4 Aplicar al registro de flujos, 10 Flujos y la galería las ediciones listadas en el [diseño](design.md#ediciones-compartidas-pendientes), después de fusionar P-02 (#238).

## 2. Evidencia

- [x] 2.1 Ejecutar Vitest y TypeScript. App: 609 de 610 pruebas en 56 archivos; la que falta es el contrato de flujos hasta aplicar 1.4, con la que pasan 610 de 610. TypeScript sin errores.
- [x] 2.2 Ejecutar en Edge el recorrido del editor y el de P-03 con datos ficticios, a 360 × 800 y a 320 × 640 con el texto al 200 %. Toques medidos: 6 en el caso usual y 15 en el largo. Cero errores y avisos de consola. Evidencia en [diseño](design.md#evidencia-local).
- [x] 2.3 Ejecutar OpenSpec estricto: `openspec validate redesign-price-flow --strict` válido. El gate de archivo queda para el cierre.
- [ ] 2.4 Completar la revisión adversarial de código y diseño desde un contexto limpio.
- [ ] 2.5 Ensayar el rollback y verificar TalkBack y texto al 200 % en el Galaxy S21 con el lote de APK.
