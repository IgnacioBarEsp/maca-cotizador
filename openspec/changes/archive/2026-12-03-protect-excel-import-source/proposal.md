## Why

En `ImportScreen.tsx`, cuando la florista ya tiene un archivo o texto cargado y elige un CSV de reemplazo que resulta demasiado grande (> 2 MB) o ilegible, el borrador anterior sigue activo y permite revisar o importar la lista equivocada. Además, si abre la revisión mientras una lectura asíncrona sigue en curso, una lectura demorada puede sobrescribir una lista pegada más reciente o la selección nueva. Cuando todas las filas del archivo tienen errores (0 filas válidas), la pantalla de revisión necesita la vista aprobada «Corrige el archivo en Excel» con identidad de la fuente, conteo, lista de errores de lectura por fila y el regreso directo «Elegir archivo o pegar celdas».

Issue de origen [#179](https://github.com/IgnacioBarEsp/maca-cotizador/issues/179).

## What Changes

- Proteger el estado de fuente vigente en `product/app/src/ui/ImportScreen.tsx` con un identificador explícito de fuente (`file` / `paste` / `none`), indicador de lectura en curso y tokens monotónicos que descartan lecturas tardías ante una nueva selección, pegado de celdas o regreso.
- Conservar la fuente anterior si la florista cancela el selector nativo o web, e invalidar de inmediato la revisión y los datos previos en cuanto elige un reemplazo (bloqueando continuar mientras lee y manteniéndolos limpios si el nuevo archivo rebasa el límite o no puede leerse).
- Implementar la vista aprobada por Ignacio el 3 de diciembre de 2026 «Corrige el archivo en Excel» para listas legibles con 0 filas válidas, mostrando fuente vigente (`precios-borrador.csv` / `Lista pegada`), conteo (`0 de N filas listas para cargar`), errores por fila y el botón «Elegir archivo o pegar celdas» de regreso a la entrada.
- Mantener sin cambios las listas mixtas (válidas + inválidas), el flujo separado del paquete JSON completo y las reglas de `product/shared/src/domain/catalog-import.ts`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-catalog` fortalece el flujo de importación desde Excel en «Cargar desde Excel» para vincular cada revisión y carga con su fuente vigente, impedir reutilizar la lista anterior cuando falla un reemplazo, descartar lecturas tardías y mostrar la pantalla de recuperación «Corrige el archivo en Excel».

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/ui/ImportScreen.tsx`, pruebas en `product/app/src/ui/catalogImportFlow.test.ts` y recorrido Edge reproducible `product/app/scripts/test-excel-import-recovery.mjs`). Reutiliza `import-files.ts` / `import-files.native.ts`, `catalog-import.ts` y `catalog-package.ts` sin cambios de servidor ni dependencias nuevas.

La evidencia se registrará en [E-029](../../../../docs/residencia/evidence/E-029-protect-excel-import-source.md). El retroceso consiste en revertir el cambio de interfaz y estado en `product/app` conservando sin tocar los insumos existentes y el dominio de importación.
