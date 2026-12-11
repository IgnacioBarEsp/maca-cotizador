# Tareas de redesign-catalog-flow (#245)

## 1. Implementación

- [x] 1.1 Registrar la línea base, el delta de `product-catalog` y el diseño P-04 A con los ajustes de la ronda 2.
- [x] 1.2 Llevar la carga desde Excel a una pantalla con selector directo, plan y un botón al pie; lo pegado se revisa con «Revisar la lista».
- [x] 1.3 Mostrar lo cargado primero y marcado «Nuevo», con «Deshacer» y «Agregar» en cada fila que quedó fuera.
- [x] 1.4 Poner «Cotizar este ramo ›» junto al precio y «Guardar y cotizar ›» con cambios.
- [x] 1.5 Actualizar el registro de flujos, 10 Flujos, la galería y el contrato de diseño.

## 2. Evidencia

- [x] 2.1 Ejecutar Vitest y TypeScript: App 633 de 633 en 56 archivos, Shared 116 de 116, sin errores de tipos.
- [x] 2.2 Ejecutar en Edge el recorrido P-04 a 360 × 800 y 320 × 640 con texto al 200 %: 3 · 9 toques, cero errores de consola; y los recorridos de Excel, ficha del ramo y pestañas.
- [x] 2.3 Ejecutar OpenSpec estricto: válido.
- [x] 2.4 Completar la revisión adversarial de código y diseño desde un contexto limpio (Major 1, Minor 8, Question 2) y corregir M1 y los Minor 1–5 con pruebas: App 636 de 636, recorrido P-04 8 de 8 (design.md, «Revisión adversarial»).
- [x] 2.5 Ensayar el rollback en una copia aislada de la base `1213419` (629 pruebas en 56 archivos) y ejecutar el gate de archivo. TalkBack y el texto al 200 % en el Galaxy S21 quedan en SKIP para el lote de APK, según E-037 y E-039 ([E-053](../../../../docs/residencia/evidence/E-053-catalog-flow-p04-archive.md)).
