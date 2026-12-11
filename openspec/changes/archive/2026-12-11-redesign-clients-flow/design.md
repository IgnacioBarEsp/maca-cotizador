## Context

P-05 rediseña F-10 «Clientas» de [10 Flujos](../../../../docs/residencia/ux/10-flujos.md). La variante B de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 y queda en la [galería](../../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

## Goals / Non-Goals

Objetivo: encontrar antes de crear y que ninguna ficha nazca a medias ni repetida desde Clientes. No se unen ni se quitan fichas que ya existen (134-C), no se piden datos nuevos (134-B) y la ficha de 134-A conserva su orden.

## Decisions

| Decisión | Por qué |
|---|---|
| El buscador ofrece «+ «nombre»» debajo de quien coincide | Quien ya existe se ve primero; agregar es la salida de una búsqueda sin dueña (P-05 B). |
| Solo un teléfono completo sin dueña se ofrece para agregar | Un número a medias no identifica a nadie. |
| Hoja corta con nombre y teléfono, sin canal | Son dos datos: cabe en el alcance de la hoja en 08. El canal empieza en WhatsApp y se cambia en la ficha con un toque. |
| Nada se escribe hasta «Guardar clienta» | El defecto de F-10 era guardar el nombre antes de conocer el teléfono. |
| El teléfono repetido cambia el único botón a «Usar esa ficha» | Dos fichas con el mismo teléfono nunca son lo que se busca; quitar el otro botón evita el error en vez de avisarlo. |
| El nombre igual solo avisa | Dos personas pueden llamarse igual. |
| Un «+» con los diez dígitos de alguien solo avisa | «+55 5000 0001» puede ser de Brasil o de Lía con un signo de más, y solo la florista lo sabe. Sigue el patrón del nombre igual: su fila abre la ficha y «Guardar clienta» sigue ahí. |
| Lo escrito va atado a la cuenta abierta (`dataScope`) | Si el servidor desconecta el teléfono o entra otra cuenta, los datos se borran; lo que se estaba escribiendo se va con ellos. Aplica a Clientes, Pedidos, las hojas del pedido, el historial, apartar y vender. |
| El repositorio vuelve a comprobar el teléfono al guardar | La dueña puede llegar por sincronización con la hoja abierta. |
| Lo escrito se conserva por búsqueda | Cerrar por error no pierde trabajo, y el teléfono de una persona nunca aparece en la hoja de otra. Sin búsqueda no se sabe de quién es: tras «Cancelar», el «+» del título empieza en blanco. |
| Teléfono completo = 10 dígitos de México que empiezan con 2 a 9, solos o tras 52, 521, +52 o +521; otro país, con su «+» y de 8 a 15 dígitos | Lo decide `quote/phone.ts` para el buscador, la hoja, la ficha, `saveClient`, WhatsApp y la llamada. La regla internacional es la del diccionario y no cambia. |
| Una sola ventana para toda la app, `ui/sheet.tsx` | `Modal` se dibuja fuera del árbol que Root oculta. Con MACA bloqueada esa ventana no se monta. Una prueba falla si otro archivo toma `Modal`, `Alert`, `KeyboardAvoidingView` o `createPortal`. |
| El botón vive fuera del desplazamiento | Con el teclado abierto o el texto al 200 % sigue a la vista. |
| De otra ficha, solo nombre y un dato | Mínimo de datos personales: reconocerla no pide su teléfono ni su nota. |
| El campo ocupa los 48 px y la línea es un elemento hermano | El texto no se mueve al pasar de leer a escribir y el objetivo es el campo, no su fila. |

### Ajustes respecto de la maqueta B

- Sin «Deshacer» tras guardar: deshacer un alta es quitar una ficha, y eso es 134-C.
- El aviso del teléfono va pegado a su campo, en dos líneas con el nombre en serif y su dato a la derecha.
- En Safari el teclado tapa la página en vez de encogerla; `useKeyboardInset` sube la hoja esa altura.
- El «+» del título termina en el margen, como en la maqueta, sin reducir su objetivo de 48 px.
- El buscador de Clientes cambia el marco negro del navegador por su línea en tinta de 2 px. Solo cambia la web: el selector «¿Para quién es?» y las demás pantallas conservan su marco.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-05](../../../../docs/residencia/ux/11-galeria.md#pantallas) B con los ajustes de la ronda 2. gemma-26b local prefirió B y GLM-4.7 local C; C deja crear repetidas y unirlas después, que es 134-C. |
| Huecos y distancia | Agregar vive donde termina la búsqueda; el aviso va bajo su campo y la acción en el botón que ya estaba al alcance. |
| Alcance de los patrones | Hoja corta de dos datos con un solo botón de contorno. Sin cajas, fichas ni cinta. |
| Símbolos | «+» agrega; el rojo marca solo un teléfono a medias o un guardado fallido. El teléfono repetido no es un error y va en tinta. |
| Familia | Crema plana, serif para nombres, sans para datos, verbos y la nota. |

Reglas que se rompen: ninguna intencional.

## Correcciones de la revisión adversarial

- **M1, bloqueo.** Aplica a «Clienta nueva», el canal, las hojas del pedido, el menú de foto y las confirmaciones. Lo escrito en la hoja vuelve al desbloquear: vive en memoria, nunca en disco, y se olvida al cerrar la hoja o el pedido. Al volver, los apartados plegables regresan cerrados, con su texto, y una fecha a medio escribir vuelve a la última válida. Un guardado que empezó antes del bloqueo sigue y mantiene los botones apagados.
- **M2, teléfono.** El teléfono de quien recibe un pedido es texto libre: no se normaliza, no identifica a nadie ni arma enlaces, así que no cambia. El Worker y el diccionario conservan su regla para poder leer fichas antiguas. Una ficha con un número incompleto de antes se muestra y se corrige; «Escribir» y «Llamar» quedan apagados. Un número internacional corto guardado por el defecto anterior no se distingue de uno real.
- **M3, teclado en Android.** `KeyboardRoom` usa `behavior="padding"` también en Android, como indica [Expo](https://docs.expo.dev/guides/keyboard-handling/): de borde a borde la ventana ya no se encoge. Si la ventana sí se encoge, el espacio añadido es cero. Sin dependencias nuevas. **Falta confirmarlo** en un emulador con Android 15 o posterior y en el S21, con «Clienta nueva» y «Anotar pago», también al abrir la hoja con el teclado ya arriba; va en el lote [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). La documentación no trata el caso de `Modal`; si ahí no llega el aviso del teclado, la alternativa es `react-native-keyboard-controller`, que es nativa. Las pantallas que no son hojas no cambian y entran en la misma comprobación.

### Segunda revisión

Contexto limpio, solo lectura, sobre `2c8e4b9`: 0 Blocker, 0 Major, 5 Minor y 1 Question. Las correcciones están en `d5ccc5a`; las respaldan sus pruebas, no una tercera lectura.

- **Minor 1, corregido.** Lo escrito en una hoja volvía tras desconectarse la cuenta con la app bloqueada. Ahora va atado al `dataScope`. `test-lock-sheets.mjs` lo prueba con «Clienta nueva» y «Anotar pago», y falla sin la corrección.
- **Minor 2, corregido en el alta.** «+55 5000 0001» ofrece la ficha de quien ya tiene ese teléfono y deja guardar el número de otro país. **Aceptado** al editar el teléfono de una ficha que ya existe: ahí no nace otra ficha y el campo guarda al salir, sin un segundo paso donde confirmar. También se acepta que una ficha antigua con 8 o 9 dígitos y «+» conserve activos «Escribir» y «Llamar»: no se distingue de un número real.
- **Minor 3, corregido.** Se reconocen los guiones largos y la clave de país entre paréntesis.
- **Minor 4, pendiente de medir.** Abrir la hoja con el teclado ya arriba depende de Android; va en el lote [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254).
- **Minor 5, corregido.** La prueba guardiana detecta también la importación por defecto, `export *`, `react-native-web`, `ToastAndroid` y las ventanas del navegador.
- **Question, límite aceptado.** La hoja de compartir, la cámara y el selector de fotos son ventanas del sistema y la app no puede cerrarlas al bloquearse. Solo muestran lo que la florista acaba de elegir.

### Preguntas

1. **Homónimas en «¿Para quién es?».** Se acepta en este cambio: es F-01 y sigue igual que en `main`. Mientras tanto, la segunda persona se crea desde Clientes.
2. **Dos teléfonos sin conexión.** Basta hasta 134-C. Avisar al sincronizar sin poder unir dejaría a la florista con un problema que no puede resolver.
3. **Borrador y cierre de la app.** Queda en memoria, por delegación. Guardarlo en disco dejaría datos personales de alguien que aún no es clienta; el costo es volver a escribir dos datos. Ignacio puede cambiarlo.

### Hallazgo menor que queda como decisión

El selector «¿Para quién es?» dice «Nombre o teléfono» porque sí busca por teléfono, pero no ofrece crear con uno nuevo: ahí la ficha nace solo con el nombre. Ofrecerlo pide la hoja corta dentro de F-01, que es otro flujo.

## Risks / Trade-offs

- Dos teléfonos sin conexión pueden crear a la misma persona a la vez; cada uno solo conoce sus fichas. Es el límite que ya existía y lo resuelve 134-C.
- El alta desde «¿Para quién es?» sigue creando solo con el nombre (F-01, fuera de este cambio); su defensa es la fila de coincidencias y D-03.
- Lo escrito sin guardar se pierde al salir de Clientes. Guardarlo en disco sería dejar datos personales de alguien que no es clienta.
- «Cancelar» y los botones conservan el tamaño del componente compartido al 200 %, como en P-04. Cumplen 48 dp.
- Con el teclado abierto a 320 px y 200 %, el título y «Cancelar» quedan arriba, a un desplazamiento; Atrás y Escape también cierran.

## Evidencia local

Verificación del 10 de diciembre de 2026 en la rama `sdd/issue-250-clients-flow`, con `main` ([#249](https://github.com/IgnacioBarEsp/maca-cotizador/issues/249) incluido) integrado y con personas y teléfonos ficticios.

| Validación | Resultado |
|---|---|
| Vitest y TypeScript | PASS. App 675 de 675 en 60 archivos, contrato de flujos y de diseño incluidos; Shared 116 de 116. TypeScript sin errores. |
| Recorrido P-05 en Edge | PASS. `test-clients-flow.mjs`, 15 de 15 pasos a 360 × 800 y a 320 × 640 con el texto al 200 %. Cero errores y avisos de consola. |
| Toques medidos | Usual 4: pestaña, ficha, teléfono y escribir. Largo 13: suma la nota, buscar y abrir a quien ya existe, cotizar y volver. Antes 4 · 15. Una clienta nueva, 7 hasta cotizar. Fichas repetidas: 0. |
| Altura de los campos al escribir | PASS. Nombre, teléfono y nota: 48 px (antes 41, 23 y 26). El texto no se mueve más de 2 px. |
| Teclado abierto | PASS. Edge con 300 px menos de página a 360 y 320 px, y la altura visible simulada de Safari. El teclado real del teléfono queda en SKIP, en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |
| Cancelar y teléfono repetido | PASS. Pruebas de componente sobre el repositorio real y recorrido en Edge: cancelar, Escape, teléfono repetido y dueña que llega antes de guardar no crean ninguna ficha. |
| Bloqueo con cada ventana abierta | PASS. `test-lock-sheets.mjs`, con «frase» y «bloqueada»: clienta nueva, canal, pago, entrega, cobro en la entrega, cancelación, menú de foto y confirmación. Ninguna se ve, recibe el foco ni escribe; lo escrito vuelve. Sin la protección, la prueba falla. La desconexión de la cuenta con la hoja abierta también se prueba y no deja nada escrito. La fase se cambia en la fixture; no se esperaron cinco minutos reales. |
| Otros recorridos en Edge | PASS. Pedidos: `test-order-detail`, `test-order-conversion`, `test-order-receipt` y `test-payment-recovery`. Clientas y cotización: `test-client-relationships`, `test-list-filters`, `test-quote-editor`, `test-quote-entry` y `test-quote-preview`. Resto: `test-bouquet-sheet`, `test-catalog-flow`, `test-catalog-tabs`, `test-price-flow`, `test-excel-import-recovery`, `test-special-dates` y `test-settings-routes`. |
| Recorridos que fallaban por pruebas desfasadas | `test-settings-routes`, `test-quote-editor`, `test-quote-entry` y `test-quote-preview` fallaban en la revisión por causas ajenas. Pasan con #249 integrado. |
| Teclado real en Android, TalkBack y Android al 200 % | SKIP. No se midieron. Pasan al lote de pruebas en el S21, [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254), con el emulador de Android 15. |
| Revisión adversarial | PASS. Dos lecturas de código y diseño en contexto limpio. La primera, sobre `50c6eb6`: 0 Blocker, 3 Major, 6 Minor y 3 Question; los Major se corrigieron en `0f24bf6`. La segunda, sobre `2c8e4b9`: 0 Blocker, 0 Major, 5 Minor y 1 Question. Detalle en [E-056](../../../../docs/residencia/evidence/E-056-clients-flow-p05-archive.md). |
| Rollback | PASS. Copia aislada de la base `5e0e175` con 643 pruebas en 57 archivos. El cambio no añade campos guardados. |
| Documentación | PASS. Enlaces relativos del cambio, E-056, la galería, 10 Flujos y el registro de actualizaciones; protocolo 08, flujos 10 y galería 11 a dos saltos del README; revisión de las seis guías. |
| Secretos y dependencias | PASS. Barrido del diff contra `main` sin firmas de credenciales ni claves privadas. `package.json` y los lockfiles no cambian. |
