## Contexto

Ignacio pidió arreglar «de una vez por todas» el desorden de reglas de diseño, con una prueba de antes y después. El diagnóstico de Gemini se verificó contra el repositorio en #216.

## Decisiones

1. **Un solo archivo, la misma ruta.** El sistema vive en `08-protocolo-de-diseno.md` porque los espejos, el hook, el gate y las specs ya apuntan ahí. 07 y 09 no se borran: la evidencia y la tesis los citan.
2. **08 sigue lo fusionado.** El subrayado con lápiz y los lugares del moño salen de #208, que ya está en `main`. La decisión 3 del issue queda superada (línea base, deriva 1).
3. **R28 con alcance.** El globo anclado es para leer; capturar de 2 a 4 datos va en una hoja corta (decisión 2 por omisión). Si Ignacio elige la C de la pantalla 2, la regla 10 se reescribe en otra ronda.
4. **Sin compuertas automáticas de diseño.** La prueba en frío sigue como diagnóstico opcional. El hook avisa una vez y no bloquea. El gate pide la evidencia humana: las cuatro preguntas y la elección de Ignacio.
5. **El gate cambia por fecha de creación.** `validateDesignAudit` lee `created:` de `.openspec.yaml`. Desde el 9 de diciembre de 2026 pide la tabla «Revisión visual» y la lee celda por celda; antes conserva las filas de la prueba en frío, para no bloquear changes en curso. Sin fecha válida falla, en vez de adivinar.
6. **`DESIGN_WORDS` más estrecho.** «Regla», «color», «fila» y «ui» disparaban el aviso en pedidos que no eran de diseño. Quedan las palabras de pantallas, prototipos y piezas visibles.
7. **Nada de la app cambia.** La auditoría de `designContract.test.ts` es una lista en E-043. Corregir esas aserciones y pantallas va en la fase C de #127.
