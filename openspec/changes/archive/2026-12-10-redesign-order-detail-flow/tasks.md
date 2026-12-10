# Tareas de redesign-order-detail-flow (#235)

## 1. Implementación

- [x] 1.1 Registrar P-01, el delta y la línea base.
- [x] 1.2 Mostrar hora, responsable, avance, saldo y pie fijo. Mantener los accesos vigentes.
- [x] 1.3 Implementar hojas de pago y entrega con saldo y actualizar el registro de flujos.

## 2. Evidencia

- [x] 2.1 Ejecutar Vitest, TypeScript y OpenSpec estricto. App: 607 pruebas en 56 archivos. TypeScript sin errores. OpenSpec: 20 de 20.
- [x] 2.2 Ejecutar los recorridos de detalle y comprobante en Edge con datos ficticios. Tres estados y la hoja a 360 × 800, más la hoja a 320 × 560. El recorrido confirma pausa, pago y anulación recibidos por sync, y reapertura tras corregir y cancelar. Evidencia en [diseño](design.md#evidencia-local).
- [x] 2.3 Completar la revisión adversarial de código y diseño y verificar los mínimos de accesibilidad. R3 registra cero Blockers y Majors. [E-048](../../../docs/residencia/evidence/E-048-order-detail-p01-archive.md) registra el cotejo con F′, acceso por teclado, foco, roles, nombres, avisos y fecha al 200 % en Edge. TalkBack y Galaxy S21 quedan en SKIP para el lote de APK.
- [x] 2.4 Verificar el gate directo de archivo de Project OS con OpenSpec estricto, rollback ensayado y [evidencia local](design.md#evidencia-local). El gate de residencia conserva la secuencia de archivo con la tesis primero.
