## Context

P-04 rediseña Catálogo por sus flujos F-11 (cargar desde Excel) y F-11b (cotizar desde la ficha del ramo) de [10 Flujos](../../../docs/residencia/ux/10-flujos.md). La variante A de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 y queda en la [galería](../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

## Goals / Non-Goals

Objetivo: una sola decisión para cargar, lo cargado a la vista y cotizar sin perder lo editado. No cambian el formato del CSV, el paquete del catálogo completo, el Worker, el esquema ni la ficha del insumo más allá del nombre puesto.

## Decisions

| Decisión | Por qué |
|---|---|
| «Cargar desde Excel» abre el selector del sistema desde Catálogo y la pantalla llega con el plan | El archivo es la única entrada habitual; el paso 1 solo pedía elegirlo (ronda 2: archivo directo, sin paso intermedio). |
| Una pantalla: cifra protagonista, «Por corregir», «Nombres repetidos», «Así se van a cargar» y un botón de contorno al pie | Tres pasos eran una decisión; la cinta de pasos sobraba (rule 1 y alcance de la cinta en 08). |
| Selector cancelado abre la misma pantalla vacía: elegir CSV, catálogo completo (web) o pegar celdas | No deja a la florista en un callejón y conserva los caminos menos frecuentes. |
| Lo pegado se revisa con «Revisar la lista» | El plan no cambia bajo el dedo mientras se escribe. |
| Tras cargar, Insumos con lo nuevo primero y la palabra «Nuevo» en tinta | Lo nuevo se ve sin un filtro; «Solo lo nuevo» se descartó porque un filtro encendido esconde el catálogo. |
| «Agregar» en cada fila que quedó fuera abre la ficha del insumo con el nombre y el precio enfocado | La fila fallida trae su acción donde se lee; «Agregar a mano» no vive en la pantalla de carga. |
| «Nuevo» y «Deshacer» duran hasta salir de Catálogo, la siguiente carga o «Deshacer»; sin temporizador | Un tiempo fijo castiga a quien lee despacio; salir de la pestaña es un final que la florista ve. |
| «Deshacer» quita solo lo de esa carga y desactiva lo que ya usa un ramo | Nunca rompe un ramo guardado; se declara en el registro como acción que borra con inverso. |
| «Cotizar este ramo ›» junto al precio con «te cuesta»; con cambios, «Guardar y cotizar ›» | Cotizar ya no desaparece al editar; guardar y cotizar es un toque. |
| «Guardar ramo» al pie solo con cambios | Sin cambios no hay nada que guardar (rule 4: una acción principal visible). |
| Una fila sin precio dice «falta el precio» | «precio «» no válido» no decía qué hacer. |

### Ajustes respecto de la maqueta A

- La maqueta ponía «Agregar a mano» en la pantalla de carga; vive solo en el catálogo, después de cargar, junto a la fila que quedó fuera.
- El banner de carga apila texto y acciones cuando el texto está al 200 % para no partir el nombre del archivo.
- La cifra protagonista se limita con `cappedSize` al texto grande.
- Un paquete JSON del catálogo completo conserva el aviso de texto y no marca «Nuevo».

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-04 A con los ajustes de la ronda 2 (selector directo; vida de «Nuevo» y «Deshacer»). gemma-26b local prefirió B y glm-4.7-flash local A; desempató la rúbrica de 08. |
| Huecos y distancia | La cifra de lo que entra y lo que no entra con su razón quedan en la primera pantalla; «Deshacer» y «Agregar» viven en la línea que nombran; «Cotizar este ramo ›» junto al precio. |
| Alcance de los patrones | Sin cinta (la carga ya no es un formulario de pasos) ni hoja corta. Un solo botón de contorno por pantalla. Acciones de texto en la línea. |
| Símbolos | «Nuevo» es una palabra en tinta, no una etiqueta de color. › marca lo que lleva a otra pantalla. El rojo marca solo la razón de una fila por corregir. |
| Familia | Crema plana, serif para nombres y cifras, sans para verbos; divisores solo con cuatro filas o más en «Así se van a cargar». |

Reglas que se rompen: ninguna intencional. Queda como Minor que el nombre del archivo se parta en su guion a 320 px con texto al 200 %.

## Risks / Trade-offs

- «Deshacer» quitaría un insumo editado después de cargar. Se acota a la vida de Catálogo y lo usado por un ramo solo se desactiva. Minor aceptado.
- A 320 px con texto al 200 % el nombre del archivo puede partirse en su guion. Minor aceptado.
- En Android el selector abre `expo-document-picker`; se probará en el lote de APK del S21.

## Evidencia local

- Vitest App: 633 de 633 pruebas en 56 archivos. Shared: 116 de 116. TypeScript sin errores.
- Recorrido nuevo `product/app/scripts/test-catalog-flow.mjs` en Edge con un CSV ficticio de 12 filas: caso usual 3 toques (Cargar desde Excel, elegir archivo, Cargar 11), largo 9 (más Agregar, precio, Guardar insumo, Ramos, ramo, Cotizar este ramo). Antes: 8 · 21. «Deshacer», «Guardar y cotizar» y 320 × 640 con texto al 200 %. Cero errores y avisos de consola.
- Recorridos `test-excel-import-recovery.mjs` (reescrito para una pantalla), `test-bouquet-sheet.mjs` y `test-catalog-tabs.mjs` en verde.
- OpenSpec estricto válido.
- Capturas y hoja de contacto en la carpeta privada de la galería, fuera del repositorio.
