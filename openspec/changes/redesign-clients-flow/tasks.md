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
- [ ] 2.5 Confirmar el teclado sobre las hojas en Android 15 (emulador) y en el S21.
- [ ] 2.6 Completar la revisión adversarial de código y diseño desde un contexto limpio.
- [ ] 2.7 Ensayar el rollback y ejecutar el gate de archivo.
