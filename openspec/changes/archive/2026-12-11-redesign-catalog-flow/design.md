## Context

P-04 rediseña Catálogo por sus flujos F-11 (cargar desde Excel) y F-11b (cotizar desde la ficha del ramo) de [10 Flujos](../../../../docs/residencia/ux/10-flujos.md). La variante A de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 y queda en la [galería](../../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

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
| «Deshacer» quita solo lo de esa carga que sigue igual a la hoja; lo editado después o usado en un ramo se queda activo y se nombra | Nunca pierde lo que la florista escribió ni rompe un ramo; nada queda oculto que una recarga duplique. Regla 9: deshacer antes que confirmar, y este deshacer tiene vuelta (la misma hoja lo devuelve), así que no pide ventana. |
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

Reglas que se rompen: ninguna intencional. El nombre del archivo ya no se parte en sus guiones; baja entero a la línea siguiente.

## Risks / Trade-offs

- «Deshacer» compara cada insumo con los campos que escribió la carga: si cambió (aunque sea por la socia, sincronizado) se queda. Puede quedar algo que la florista sí quería quitar; lo borra desde su ficha, con confirmación. Es el lado seguro.
- Si otro dispositivo usó un insumo de la carga en un ramo que aún no sincroniza, «Deshacer» puede quitarlo; ese ramo lo marca «ya no está en tu catálogo». Es el mismo riesgo que «Borrar» de `removeMaterial`. Minor aceptado.
- Un nombre de archivo más ancho que la línea entera se corta por el ajuste del navegador; es el único corte posible.
- En Android el selector abre `expo-document-picker`; se probará en el lote de APK del S21.

## Evidencia local

Verificación del 10 de diciembre de 2026 en la rama `sdd/issue-245-catalog-flow`, con `main` integrado y datos ficticios.

| Validación | Resultado |
|---|---|
| Vitest y TypeScript | App 636 de 636 en 56 archivos (antes de la revisión, 633), contrato de flujos incluido. Shared 116 de 116. TypeScript sin errores. |
| Recorrido P-04 en Edge | PASS. `test-catalog-flow.mjs`, 8 de 8 con un CSV ficticio de 12 filas a 360 × 800 y a 320 × 640 con el texto al 200 %. Incluye «Deshacer» con un insumo editado y el selector cerrado sin aviso. Cero errores y avisos de consola. |
| Toques medidos | Caso usual 3: Cargar desde Excel, elegir archivo y Cargar 11. Caso largo 9: suma Agregar, precio, Guardar insumo, Ramos, ramo y Cotizar este ramo. Antes 8 · 21. |
| Otros recorridos en Edge | PASS. `test-excel-import-recovery.mjs` (reescrito para una pantalla), `test-bouquet-sheet.mjs`, `test-catalog-tabs.mjs` y `test-price-flow.mjs`. |
| `test-quote-entry.mjs` | FAIL ajeno a este cambio. En `main` no arranca por la ruta previa `landing/assets/fotos`; aquí se apunta a `docs/residencia/landing-archivo`, solo en la prueba. Con la ruta corregida se detiene igual en `main` y en esta rama: espera «¿Qué vamos a cotizar hoy?», que #208 quitó de Cotizar. |
| Texto al 200 % en Android y TalkBack | SKIP. Quedan para el lote de APK con el Galaxy S21, con el selector de archivos del teléfono. |
| Revisión adversarial | PASS. Contexto limpio, código y diseño: 0 Blocker, 1 Major, 8 Minor y 2 Question. M1 y Minor 1 a 5 corregidos en `be6b5af`; Minor 6 a 8 aceptados con su razón abajo y en [E-053](../../../../docs/residencia/evidence/E-053-catalog-flow-p04-archive.md). |
| Rollback | PASS. Copia aislada de la base `1213419` con 629 pruebas en 56 archivos. El cambio no añade campos guardados. |
| Documentación | PASS. Enlaces y anclas relativos del cambio, E-053, la galería, 10 Flujos y el registro de actualizaciones; protocolo 08, flujos 10 y galería 11 a dos saltos del README; revisión de las seis guías. |
| Secretos y dependencias | PASS. Barrido del diff contra `main` sin firmas de credenciales ni claves privadas. `package.json` y los lockfiles no cambian. |

## Revisión adversarial: correcciones y preguntas

- **M1** corregido: `undoImport` recibe lo que escribió la carga (`ImportedMaterial`), quita solo lo intacto y sin ramo, y nunca desactiva. Pruebas en `repository.test.ts`. El registro de flujos dice ahora lo que hace.
- **Minor 1** corregido: `importMaterialsWithIds` devuelve lo creado y el error que la detuvo; Catálogo marca lo que entró, ofrece «Deshacer» y muestra la razón.
- **Minor 2** corregido: `releaseOnReturn` suelta el candado de «Cargar desde Excel» un segundo después de que la página recupera el foco o la visibilidad.
- **Minor 3** corregido: `saveModel` devuelve el ramo guardado y «Guardar y cotizar» cotiza ese.
- **Minor 4** corregido: el nombre del archivo lleva WORD JOINER tras sus guiones y va pegado a «de».
- **Minor 5** corregido: «Nuevo» en sans regular, tinta.
- **Minor 6** (tamaño fijo de `TextAction`) se deja: es del componente compartido y cambia todas las pantallas; va con la revisión de texto grande del kit. Cumple 48 dp.
- **Minor 7** (nombre del archivo en serif) se deja: la línea es una frase sobre lo que hiciste, no el nombre de una cosa del catálogo; mezclar familias dentro de una línea de 15 px se lee como error a 320 px. Decisión de diseño.
- **Minor 8** anotado en riesgos.

**Pregunta 1.** «Cotizar este ramo ›» es un verbo que actúa sobre este ramo: la regla 3 pone en serif el paso que se nombra por su destino («Precios ›»); aquí el nombre es la acción, así que va en sans. El › solo avisa que cambia de pantalla.

**Pregunta 2.** Sí, es lo buscado: «Agregar» es trabajo de la florista a mano, no de la hoja. No se marca «Nuevo» (ya lo ve en su aviso «Se guardó») y «Deshacer» no lo quita, porque deshacer la carga no debe borrar lo que ella escribió.
