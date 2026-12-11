# Tareas de redesign-clients-flow (#250)

## 1. Implementación

- [x] 1.1 Registrar la línea base, el delta de `product-quoting` y `product-experience` y el diseño P-05 B con los ajustes de la ronda 2.
- [x] 1.2 Hacer que el buscador de Clientes encuentre por nombre o teléfono y ofrezca agregar lo que nadie tiene.
- [x] 1.3 Crear la hoja «Clienta nueva»: nada se escribe hasta «Guardar clienta», el teléfono repetido lleva a su ficha y el nombre igual avisa.
- [x] 1.4 Llevar los campos de nombre, teléfono y nota a 48 px al escribir y la nota a sans.
- [x] 1.5 Actualizar el registro de flujos, 10 Flujos, la galería, el protocolo 08 y el contrato de diseño.

## 2. Evidencia

- [x] 2.1 Ejecutar Vitest y TypeScript en App y Shared, con pruebas de duplicadas y de cancelar sin guardar.
- [x] 2.2 Ejecutar en Edge el recorrido P-05 a 360 × 800 y 320 × 640 con texto al 200 % y teclado abierto: 4 · 13 toques, cero errores de consola; y los recorridos de la ficha y Catálogo.
- [x] 2.3 Ejecutar OpenSpec estricto: válido.
- [x] 2.4 Corregir los hallazgos de la revisión: ventanas sobre el bloqueo, teléfono incompleto, teclado en Android y menores, con sus pruebas.
- [x] 2.5 Llevar a un lote propio las comprobaciones en el teléfono que esta PC no puede hacer. El teclado sobre las hojas en Android 15, la hoja abierta con el teclado ya arriba, TalkBack y el 200 % en el S21 quedan en **SKIP**, sin medir, en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254).
- [x] 2.6 Completar la revisión adversarial de código y diseño desde un contexto limpio, dos veces. Primera: 3 Major y 6 Minor. Segunda: 0 Blocker, 0 Major y 5 Minor. Corregir los Major y los Minor de la segunda que no dependen del teléfono, con sus pruebas (design.md, «Segunda revisión»).
- [x] 2.7 Ensayar el rollback en una copia aislada de la base `5e0e175` (643 pruebas en 57 archivos) y ejecutar el gate de archivo ([E-056](../../../../docs/residencia/evidence/E-056-clients-flow-p05-archive.md)).
