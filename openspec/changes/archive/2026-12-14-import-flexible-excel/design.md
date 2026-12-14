# Diseño

## Decisiones

- XLSX entra por los mismos selectores y estado de lectura que CSV. La primera hoja se prepara con el lector flexible y usa las mismas validaciones de catálogo, vista previa y confirmación. CSV, TSV y pegado conservan su parser.
- P-04 A conserva la estructura y los controles. El cambio de texto queda en el aviso de error existente, con una instrucción por frase.
- El selector expone una lectura diferida de bytes. La pantalla comprueba el tamaño antes de leer y descarta resultados de selecciones reemplazadas.
- El ZIP conserva el máximo de 8 MiB declarados y añade un tope de 256 entradas. El lector descarta hojas de más de 5000 filas antes de convertirlas en texto.

## Dependencias y riesgos

- `read-excel-file` 9.3.25 (MIT) y `fflate` ya existen en la app.
- Un ZIP grande puede congelar la lectura local. Los límites de archivo, entradas y filas acotan las listas admitidas. Las cabeceras del ZIP siguen declarando el tamaño descomprimido.
- La integración con el selector del SO requiere comprobar XLSX en un teléfono. El caso se cubre localmente con un selector simulado y archivos ficticios.
- El gate pre-propose se ejecutó y no pudo consultar GitHub desde esta sesión. La tarea proporcionó el bloque de alcance de #261.

## Evidencia esperada

Vitest de app y shared, TypeScript y OpenSpec estricto. Quedan por recoger el recorrido en un teléfono, la revisión visual y la revisión independiente antes del archivo.
