# E-611 · Edición simultánea de presentaciones

[#611](https://github.com/IgnacioBarEsp/maca-cotizador/issues/611).

El Worker exige la revisión observada para cambiar presentaciones. La cadena de un dispositivo solo se admite cuando la última escritura corresponde a una presentación o al alta del mismo insumo. Una edición de nombre no acredita una edición de costo. El registro de auditoría conserva el tipo de operación y su anclaje a la fila como metadatos.

## Evidencia local

- Worker real en D1 de ensayo. `vitest run test/sync.test.ts test/workshop-backup.test.ts` · 37 pruebas correctas. Incluye dos dispositivos, antecedente ordinario, base aparentemente vigente con antecedente inválido, pérdida de acuse, respuesta parcial y reenvío.
- Motor. `vitest run test/engine.test.ts` · 39 pruebas correctas. Alta sin conexión, dos cambios del mismo dispositivo y los dos caminos de guardado normal o por Excel.
- Una respuesta parcial conserva el parche ordinario pendiente y vuelve a mostrar la lista autoritativa cuando se rechaza una lista. El cliente no da a una lista pendiente la revisión de otra persona.
- Respaldo de taller y recuperación en D1 sintético. La marca usa `change_log` existente y el lector consume la misma tabla. El historial de catálogo y la cola se conservan.

## Activación y reversión

El contrato se integra junto con [#607](E-607-contrato-presentaciones.md). Antes de activar las escrituras, [#615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615) comprueba la actualización, las colas y un lector de regreso compatible.

Revisión independiente en contexto limpio. Cero Blockers, cero Majors. Una edición ordinaria sin conexión seguida de una lista puede enviar la lista a revisión aunque solo escriba una socia. La lista propuesta se conserva en la recuperación. #615 debe comprobar el aviso con el cliente integrado.

Los prefijos P1/R1/P2/R2 conservan el antecedente y la revisión vista. Tras reconocer un alta, el cliente conserva la secuencia y recupera el material al restaurar una copia anterior al alta. El servidor rechaza una escritura de lista sin revisión. Los tipados de dominio y Worker pasan. La copia de taller sintético se restaura con la fila y la secuencia correctas. No cambian permisos, retención ni datos de identidad.

OpenSpec estricto 46 PASS. Constructor, sincronía repetida y OPSX en verde. Doctor 14 PASS y cero FAIL. Pruebas de gobierno 45 PASS.
