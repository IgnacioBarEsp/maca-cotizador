La evidencia de cada tarea queda en [E-022](../../../../docs/residencia/evidence/E-022-quote-editor-in-place.md).

## 1. Preparación

- [x] 1.1 Verificar #163, #164 y el gate de propuesta. Registrar las suites de partida antes de editar la app.
- [x] 1.2 Validar propuesta y deltas con el OpenSpec local estricto.

## 2. Editor y vista previa

- [x] 2.1 Ajustar la jerarquía, precio, ganancia, motivo, tamaño, temporada y acción principal de la alternativa B.
- [x] 2.2 Editar la receta en el lugar con búsqueda, stepper, lista larga y deshacer.
- [x] 2.3 Reusar el selector de clienta de 134-A en «Para». Editar el nombre para la tarjeta en el lugar.
- [x] 2.4 Mostrar el guardado de ramo nuevo en la vista previa y confirmar el regreso con cambios.

## 3. Evidencia

- [x] 3.1 Probar render, repositorio y contrato visual. Comparar importes al centavo contra `5fb02cd`.
- [x] 3.2 Recorrer Edge a 360 × 800 con datos ficticios. Adjuntar capturas, auditoría del paso 5, prueba en frío y primer vistazo con `--orden`.
- [x] 3.3 Ejecutar suites completas, typecheck y OpenSpec estricto. Registrar la revisión de código y de diseño.
- [x] 3.4 Preparar readiness y residency-state-review. Registrar la elección de Ignacio («Ver tarjeta») y el hallazgo R-01 (#169).
- [x] 3.5 Sanear R-01 dentro de #164. Verificar que un guardado en cola no sobreviva a la revocación y que el editor mantenga los guardados del mismo ámbito.

## 4. Correcciones de revisión

- [x] 4.1 Resolver R-02 a R-06 y R-08 con pruebas de repositorio, teclado, navegación y contrato visual.
- [x] 4.2 Aplicar D-02, D-03 y D-05 a D-09 según las decisiones de la tarea. Registrar en E-022 el resto de los hallazgos y decisiones.
- [x] 4.3 Repetir suites, typecheck, OpenSpec estricto, recorridos y capturas de Edge, prueba en frío y primer vistazo.
