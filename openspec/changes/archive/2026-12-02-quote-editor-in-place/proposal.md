Issue de origen #164. [Editor de cotización](https://github.com/IgnacioBarEsp/maca-cotizador/issues/164). Forma parte de [#141](https://github.com/IgnacioBarEsp/maca-cotizador/issues/141) y del [plan de residencia](../../../../docs/residencia/README.md). #163 (134-A) está en `main` desde `5fb02cd`.

## Why

La florista necesita ajustar una receta y revisar cuánto cobra y cuánto gana en la misma pantalla. El editor de partida abre otros destinos para elegir ingredientes y clientas, y deja las cifras entre controles y avisos.

## What Changes

- Aplicar la alternativa B aprobada por Ignacio con las correcciones de la crítica y los patrones P1–P6.
- Editar receta, tamaño, motivo, clienta y nombre para la tarjeta en el lugar. Mostrar el precio y la ganancia en el fondo de la pantalla.
- Mover el guardado de un ramo nuevo junto a Compartir y ofrecer Descartar al regresar con cambios.
- Sanear R-01 ([#169](https://github.com/IgnacioBarEsp/maca-cotizador/issues/169)): invalidar las escrituras del ámbito de datos que se revoca, incluido el guardado del editor que esté en cola.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-quoting` documenta las acciones del editor, la consulta de referencias y la salida con cambios.
- `product-experience` aplica el contrato visual de la alternativa B al editor.
- `product-foundation` protege el almacén local contra escrituras de una sesión revocada.

## Impact

Superficies `documentation` y `ui` para la app y su evidencia, y `auth-security` y `data-migration-sync` para el saneamiento de la revocación en el motor compartido y el ámbito de datos del editor. Dependencia cumplida en #163. Se verifica el cálculo con casos al centavo y recorridos móviles, y la persistencia de los borradores con pruebas de concurrencia y aislamiento local. Para revertir, restaurar la app anterior. Los borradores conservan su formato. Fuera de alcance quedan presupuesto, ramo especial, Worker, D1 y el resto de la tarjeta compartida. El APK se compila para QA.
