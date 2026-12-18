# Verificación final de la web v1.17 en producción · #65

18 de diciembre de 2026 · [Encargo #65](https://github.com/IgnacioBarEsp/maca-cotizador/issues/65) · [Flujos](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md) · [Producción y traspaso](<../guia/07 PRODUCCION Y TRASPASO.md>) · [Respaldo y restauración](<../guia/06 RESPALDO Y RESTAURACION.md>) · [Política sin conexión](E-455-politica-sin-conexion.md).

Esta es la lista que se corre al terminar, una vez publicada la web v1.17 del taller (D-063: el entorno «qa» es la producción del taller). Se corre en tres navegadores:
- **iPhone:** Safari, y la app instalada en la pantalla de inicio cuando el paso lo pide.
- **Edge:** PC con Windows, ventana a 1366 × 850 o más.
- **Chrome:** PC con Windows, misma ventana.

Cada fila tiene un paso, el resultado esperado y una casilla por navegador. Al correrla, cada casilla se cambia por una de estas marcas:
- **✓** pasa;
- **✗** falla (se anota debajo de la tabla qué se vio);
- **—** no aplica o la función aún no está en la web v1.17 (se anota cuál).

## Antes de empezar

- La dirección de producción del taller no se escribe en este archivo ni en el PR: es secreta. Ignacio la tiene.
- Solo datos ficticios: «Clienta Prueba», teléfono 55 0000 0000, ramos y precios inventados. Nada de clientas, recetas ni costos de MACA.
- Las capturas van a la carpeta privada que Git ignora, nunca al repositorio.
- Una cuenta ficticia con rol de administradora y otra de colaboradora, creadas para esta prueba.
- Al terminar, se borra lo creado (cotizaciones, pedidos y clientas de prueba) o se anota que queda para la siguiente ronda.
- Un fallo se abre como issue con «Refs #65», el flujo (F-NN), el navegador y lo que se vio, sin datos reales.

## 1. Instalar en la pantalla de inicio

| # | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|
| 1.1 | Abrir la dirección del taller. | Carga la Bienvenida de la v1.17 sin errores ni pantalla en blanco. | ☐ | ☐ | ☐ |
| 1.2 | iPhone: Compartir → «Agregar a inicio». PC: menú del navegador → «Instalar MACA» (o el ícono de instalar de la barra de dirección). | Se ofrece instalar con el nombre «MACA» y su ícono. | ☐ | ☐ | ☐ |
| 1.3 | Abrir MACA desde el ícono instalado. | Abre en su propia ventana, sin barra de dirección, en la misma cuenta y con lo ya guardado. | ☐ | ☐ | ☐ |
| 1.4 | Cerrar la app instalada y abrirla otra vez. | Vuelve a la última pestaña del taller; no pide entrar otra vez si la sesión sigue viva. | ☐ | ☐ | ☐ |
| 1.5 | PC: abrir MACA en una segunda pestaña del mismo navegador. | Dice «MACA ya está abierta en otra pestaña» y no mezcla cambios. | — | ☐ | ☐ |

## 2. Entrar y salir de una cuenta (F-13, F-13b)

| # | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|
| 2.1 | En Bienvenida, tocar «Iniciar sesión». | Abre el formulario de acceso en la misma pantalla (P-86). | ☐ | ☐ | ☐ |
| 2.2 | Escribir la clave y tocar «Mostrar», luego «Ocultar». | La clave se ve y se oculta sin perder lo escrito. | ☐ | ☐ | ☐ |
| 2.3 | Entrar con una clave equivocada. | Un aviso claro debajo del botón; no entra ni borra el correo. | ☐ | ☐ | ☐ |
| 2.4 | Entrar con la cuenta ficticia de administradora. | Abre el taller en Cotizar (P-87, P-91) con su nombre en la cabecera. | ☐ | ☐ | ☐ |
| 2.5 | En Bienvenida, «Crear cuenta» con un correo ficticio nuevo y claves distintas. | Señala que las claves no coinciden. Con claves iguales queda «esperando a una administradora» y el taller sigue cerrado. | ☐ | ☐ | ☐ |
| 2.6 | Con la administradora, abrir Más › «Personas del taller» y aprobar la solicitud. | La persona aparece primero con «Aprobar» y «Rechazar»; al aprobar, puede entrar. | ☐ | ☐ | ☐ |
| 2.7 | «Olvidé mi clave» → escribir el correo → «Enviar enlace». | Pide solo el correo y responde sin iniciar sesión. | ☐ | ☐ | ☐ |
| 2.8 | «Seguir sin cuenta», si la política lo permite. | Entra a un espacio separado; si el taller exige cuenta, lo dice y no deja pasar. | ☐ | ☐ | ☐ |
| 2.9 | Cerrar sesión (cabecera › cuenta, o Más › «Mi cuenta» › «Cerrar sesión»). | Pide confirmar; lo no enviado queda apartado y vuelve a Bienvenida. | ☐ | ☐ | ☐ |
| 2.10 | Entrar con otra cuenta en el mismo navegador teniendo algo sin enviar. | Aparece la decisión de P-13: «Volver a la cuenta anterior» o «Dejar pendiente y entrar». Nada se mezcla. | ☐ | ☐ | ☐ |

## 3. Flujos de la app

La navegación de la v1.17 es Cotizar, Agenda, Clientes y Más (P-90). Las filas siguen [10 Flujos](../ux/10-flujos.md) y sus rutas web P-91 a P-111.

### 3.1 Navegación, Más y APK (F-15, P-84, P-89, P-90)

| # | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|
| 3.1.1 | Tocar cada pestaña: Cotizar, Agenda, Clientes, Más. | Cada una abre su vista en un toque; la seleccionada queda marcada. | ☐ | ☐ | ☐ |
| 3.1.2 | Tocar la marca en la cabecera. | Vuelve a Cotizar. | ☐ | ☐ | ☐ |
| 3.1.3 | Tocar la campana y la cuenta de la cabecera. | Abren Avisos y Mi cuenta. | ☐ | ☐ | ☐ |
| 3.1.4 | En Más, tocar cada fila. | Cada fila abre su destino. «Personas del taller» solo la ve la administradora; «Papelera» solo si hay algo que recuperar. | ☐ | ☐ | ☐ |
| 3.1.5 | Más › «Descargar APK para Android». | Anuncia la búsqueda, informa la versión o distingue «sin versión» de un fallo; repetir vuelve a buscar. | ☐ | ☐ | ☐ |

### 3.2 Cotizar (F-01, F-02, F-03, F-03b, F-04, F-17)

| # | Flujo | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|---|
| 3.2.1 | F-01 | Cotizar → tocar un ramo. | El editor abre con el primer tamaño disponible en un toque. | ☐ | ☐ | ☐ |
| 3.2.2 | F-01 | Elegir flor → familia → ramo. | Tres toques hasta la receta. | ☐ | ☐ | ☐ |
| 3.2.3 | F-02 | Tocar + en una línea de la receta. | Sube la cantidad y el precio cambia en el mismo lugar. | ☐ | ☐ | ☐ |
| 3.2.4 | F-02 | «Añadir flores e insumos» → buscar → elegir. | La ventana se cierra y la opción tiene una unidad más. Cerrar sin elegir no cambia nada. | ☐ | ☐ | ☐ |
| 3.2.5 | F-02 | Escribir un precio fijo y luego volver al automático. | El precio escrito se respeta; un toque devuelve el automático. | ☐ | ☐ | ☐ |
| 3.2.6 | F-02 | «Elige otra opción» → elegir un modelo. Retirar una opción y tocar «Deshacer». | Aparece la segunda opción; «Deshacer» recupera ambas recetas. | ☐ | ☐ | ☐ |
| 3.2.7 | F-02 | «Ajustes y descuentos» → «Aplicar descuento» → importe y motivo → confirmar. | El descuento se ve con su motivo; cerrar sin confirmar conserva el precio. | ☐ | ☐ | ☐ |
| 3.2.8 | F-03 | Cotizar → «Desde cero» → añadir dos insumos. | Un borrador nuevo con esas líneas y su precio. | ☐ | ☐ | ☐ |
| 3.2.9 | F-03b | «Adjuntar foto» → elegir una imagen ficticia. Cambiarla, quitarla y «Deshacer». | La miniatura cambia; quitar ofrece «Deshacer». La foto no sale en lo que ve la clienta sin elegirla. | ☐ | ☐ | ☐ |
| 3.2.10 | F-04 | Cotizar → «Por presupuesto» → escribir un monto o tocar un atajo. | Se listan los ramos que caben; si ninguno cabe, dice cuánto falta. | ☐ | ☐ | ☐ |
| 3.2.11 | F-01, P-97 | «Guardar y salir». Recargar la página. Mis cotizaciones → «Retomar». | Una sola fila por propuesta; al retomar, todo está como se dejó. | ☐ | ☐ | ☐ |
| 3.2.12 | F-17 | Guardar la cotización como ramo nuevo. | El ramo aparece en Administrar ramos con la receta ajustada. | ☐ | ☐ | ☐ |

### 3.3 Enviar, responder y apartar (F-05, F-06, F-06b)

| # | Flujo | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|---|
| 3.3.1 | F-05 | «Revisar mensaje» → elegir fotos, condiciones y folio → copiar, descargar o compartir. | El mensaje sale con lo elegido. Cerrar conserva el borrador. | ☐ | ☐ | ☐ |
| 3.3.2 | F-05 | «Ya la envié». | Queda en «Por responder»; «Deshacer» la regresa a borrador. | ☐ | ☐ | ☐ |
| 3.3.3 | F-05 | Por responder → cotización → opción → «Ya aceptó». | Queda «Falta apartar». «Corregir respuesta» la devuelve a Por responder. | ☐ | ☐ | ☐ |
| 3.3.4 | F-05 | En otra cotización, «No le interesó». | Sale de Por responder y se puede deshacer. | ☐ | ☐ | ☐ |
| 3.3.5 | F-06 | «Apartar el pedido» → recogida o envío → encargo → anticipo → confirmar. | Un pedido con su folio, su día y su saldo. Atrás antes de confirmar conserva la aceptación. | ☐ | ☐ | ☐ |
| 3.3.6 | F-06 | En Apartar, «Otro ramo» y «Añadir un detalle»; quitar uno y «Deshacer». | El total se actualiza; «Deshacer» devuelve la partida antes de confirmar. | ☐ | ☐ | ☐ |
| 3.3.7 | F-06b | Venta en tienda con efectivo, si está en la web. | Venta pagada y entregada con saldo cero; se busca por folio. | ☐ | ☐ | ☐ |

### 3.4 Agenda, cobro y entrega (F-07, F-08, F-09, F-09b, F-16)

| # | Flujo | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|---|
| 3.4.1 | F-08 | Agenda → elegir la fecha del pedido de prueba, o buscar su folio. | Aparece el pedido; el detalle reúne día, entrega, saldo y receta. | ☐ | ☐ | ☐ |
| 3.4.2 | F-07 | En el pedido, anotar un pago parcial. | El saldo baja en el mismo lugar. | ☐ | ☐ | ☐ |
| 3.4.3 | F-07 | Anular ese pago. | Pide confirmar; el saldo vuelve y el pago queda anulado en el historial. | ☐ | ☐ | ☐ |
| 3.4.4 | F-09 | Preparar → marcar listo → confirmar recogida o entrega. | Cada paso cambia la etapa; si falta cobrar, lo pregunta. | ☐ | ☐ | ☐ |
| 3.4.5 | F-09b | En otro pedido de prueba, «Cancelar pedido». | Pregunta qué pasa con el anticipo y pide confirmar; sale de la agenda. | ☐ | ☐ | ☐ |
| 3.4.6 | F-16 | Más › «Pagos por revisar», y la Papelera si aparece. | Lo que espera revisión se ve con su motivo; nada se borra sin confirmar. | ☐ | ☐ | ☐ |

### 3.5 Clientes (F-10)

| # | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|
| 3.5.1 | Clientes → buscar «Clienta Prueba» → abrir ficha → editar la nota → guardar. | Dos toques desde el directorio para editar; el cambio queda al volver. | ☐ | ☐ | ☐ |
| 3.5.2 | Crear una clienta nueva con un teléfono que ya existe. | Dice de quién es el teléfono y ofrece usar esa ficha. | ☐ | ☐ | ☐ |
| 3.5.3 | Desde un ramo, elegir clienta, cancelar la elección. | El ramo no cambia. | ☐ | ☐ | ☐ |

### 3.6 Catálogo, compras y ventas (F-11, F-11b, F-19, F-20)

| # | Flujo | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|---|
| 3.6.1 | F-11 | Más › «Flores e insumos» → añadir un insumo ficticio → confirmar. | Aparece en la lista con su precio; salir sin confirmar conserva el anterior. | ☐ | ☐ | ☐ |
| 3.6.2 | F-11 | «Pegar desde Excel» con tres filas ficticias → revisar → confirmar. | Las filas entran; «Deshacer» recupera la revisión. | ☐ | ☐ | ☐ |
| 3.6.3 | F-11 | Más › «Administrar ramos» → ficha → quitar un tamaño → «Deshacer». | El tamaño vuelve; «Descartar» pide confirmar. | ☐ | ☐ | ☐ |
| 3.6.4 | F-11b | En la ficha, elegir tamaño → «Cotizar». | Abre el editor con ese tamaño. | ☐ | ☐ | ☐ |
| 3.6.5 | F-20 | Más › «Compras» → periodo → marcar un faltante o anotar existencias. | Los faltantes salen de los pedidos de prueba; el recuento se corrige desde «En el taller». | ☐ | ☐ | ☐ |
| 3.6.6 | F-19 | Más › «Ventas por temporada» → periodo. | Cifras y ramos más vendidos, sin poder escribir nada. | ☐ | ☐ | ☐ |

### 3.7 Reglas, fechas, avisos y ayuda (F-12, F-14, F-15, F-18)

| # | Flujo | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|---|
| 3.7.1 | F-12 | Más › «Reglas y precios» → cambiar un precio de referencia → guardar. | Se guarda y la siguiente cotización lo usa. | ☐ | ☐ | ☐ |
| 3.7.2 | F-18 | En Reglas y precios, apagar un turno de un día y marcar un día sin envío. | Ese día ya no ofrece el turno al apartar; quitarlo ofrece «Deshacer». | ☐ | ☐ | ☐ |
| 3.7.3 | F-14 | Más › «Fechas y promociones» → agregar una fecha ficticia → quitarla → «Deshacer». | La fecha vuelve; las de México no se quitan, solo se apagan. | ☐ | ☐ | ☐ |
| 3.7.4 | F-15 | Más › «Avisos». | Se ven el resumen del día y los recordatorios; cambiar uno no toca datos. | ☐ | ☐ | ☐ |
| 3.7.5 | F-15 | Más › «Ayuda y recorrido». | Abre la ayuda y deja volver a ver la Bienvenida y regresar al taller. | ☐ | ☐ | ☐ |

## 4. Trabajo sin red y reconexión

Sin red: en el iPhone, modo avión; en la PC, apagar el Wi-Fi o desconectar el cable.

| # | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|
| 4.1 | Con la app abierta, quitar la red. | Un aviso dice que no hay conexión; la pantalla no se queda en blanco. | ☐ | ☐ | ☐ |
| 4.2 | Sin red, crear una cotización y guardarla. | Se guarda en el navegador y queda marcada como pendiente de enviar. | ☐ | ☐ | ☐ |
| 4.3 | Sin red, recargar la página (o cerrar y abrir la app instalada). | Abre desde lo guardado, con la cotización del paso anterior. | ☐ | ☐ | ☐ |
| 4.4 | Devolver la red. | Lo pendiente se envía solo (o con «Guardar todo ahora») y el aviso desaparece. | ☐ | ☐ | ☐ |
| 4.5 | Desde otro navegador con la misma cuenta, buscar esa cotización. | Aparece igual que en el que la creó. | ☐ | ☐ | ☐ |
| 4.6 | Quitar la red a mitad de «Apartar el pedido» y confirmar. | No se pierde ni se duplica: o se aparta al volver la red o dice qué falta. | ☐ | ☐ | ☐ |

## 5. Dos teléfonos con la misma cuenta

Se usan el iPhone y la PC (o dos navegadores de la PC) con la misma cuenta ficticia.

| # | Paso | Resultado esperado | iPhone + PC |
|---|---|---|---|
| 5.1 | Crear una clienta en el iPhone. | Aparece en la PC al actualizar o al volver a la pestaña. | ☐ |
| 5.2 | Anotar un pago en la PC. | El iPhone muestra el mismo saldo. | ☐ |
| 5.3 | Cambiar el mismo precio de referencia en los dos a la vez. | El segundo en guardar ve «Revisar» con su cambio y elige cuál queda; nada se pierde en silencio. | ☐ |
| 5.4 | Cambiar el mismo turno en los dos. | Queda una pregunta bajo su fila: «Conservar la otra» o «Usar la mía». | ☐ |
| 5.5 | Quitar la red al iPhone, editar la misma clienta en los dos, devolver la red. | Ningún cambio desaparece sin aviso; lo que no entró queda en «Guardado». | ☐ |
| 5.6 | Cerrar sesión en uno. | El otro sigue dentro y sin errores. | ☐ |

## 6. Aviso del respaldo

El vigilante es el Workflow «Vigilar respaldo del taller» (D-063). Necesita los pasos de la [guía 07](<../guia/07 PRODUCCION Y TRASPASO.md>): la llave pública del respaldo y el token de solo lectura de KV.

| # | Paso | Resultado esperado | Hecho |
|---|---|---|---|
| 6.1 | Correr el Workflow a mano con «probar_aviso». | Abre y cierra un issue de prueba, sin leer producción ni secretos. | ☐ |
| 6.2 | Revisar el correo y la app de GitHub de quien vigila el repositorio. | Llegó el aviso del issue de prueba. | ☐ |
| 6.3 | Con la variable `RESPALDO_TALLER_ACTIVO = true`, correr el Workflow normal. | Job «check» en verde: el respaldo tiene llave y la última copia tiene menos de 48 horas. | ☐ |
| 6.4 | Leer el resumen de la corrida. | Solo estado, fecha y edad; ni filas ni valores de secretos. | ☐ |
| 6.5 | Revisar que `/health` del taller no muestre el estado del respaldo. | `/health` no dice nada del respaldo. | ☐ |

## 7. Tema Noche, texto grande y reducir movimiento

| # | Paso | Resultado esperado | iPhone | Edge | Chrome |
|---|---|---|---|---|---|
| 7.1 | Poner el sistema en modo oscuro y abrir MACA. | Bienvenida y formularios se ven en Noche, con texto legible. | ☐ | ☐ | ☐ |
| 7.2 | Más › «Preferencias» › Apariencia → Noche. | Todo el taller pasa a Noche: cabecera, pestañas, Más, editor, agenda y hojas. Ningún texto oscuro sobre fondo oscuro. | ☐ | ☐ | ☐ |
| 7.3 | Volver a Día. | Todo regresa a Día sin recargar. | ☐ | ☐ | ☐ |
| 7.4 | Texto al 200 %: iPhone, Safari › «aA» › 200 %; PC, Ctrl + hasta 200 %. Recorrer Cotizar, el editor, Apartar y la Agenda. | Nada se corta ni se encima, los botones se leen completos y no hay palabras partidas. | ☐ | ☐ | ☐ |
| 7.5 | Con texto al 200 %, ventana angosta (360 px o el iPhone vertical). | El pie fijo no tapa el último campo; todo se alcanza con desplazamiento. | ☐ | ☐ | ☐ |
| 7.6 | Activar «Reducir movimiento» en el sistema (iPhone: Accesibilidad › Movimiento; Windows: Accesibilidad › Efectos visuales › Efectos de animación apagado). | Las hojas y los avisos aparecen con un fundido corto, sin deslizarse. | ☐ | ☐ | ☐ |
| 7.7 | Más › «Preferencias» › «Reducir movimiento» encendido con el sistema normal. | Mismo resultado que 7.6 dentro de MACA. | ☐ | ☐ | ☐ |
| 7.8 | PC: recorrer Cotizar → editor → Revisar mensaje solo con el teclado (Tab, Enter, Escape). | El foco se ve siempre; Escape cierra la hoja abierta. | — | ☐ | ☐ |

## Notas para quien corre la lista

Al leer `main` (a92c73ff) en el código del taller conectado, `product/app/src/shell/ConnectedQuote117.tsx`, se vio lo siguiente. Si sigue igual al correr la lista, esas filas salen **—** o **✗** y se anota:
- El marco del taller se dibuja siempre en Día y con movimiento reducido (`night={false}`, `reducedMotion={true}`). La Bienvenida sí sigue el modo oscuro del sistema (`ConnectedEntry117.tsx`). Afecta a 7.2, 7.3 y 7.7.
- En Más, solo abren Compras, Mis cotizaciones, Flores e insumos, Administrar ramos y Ventas por temporada. Las demás filas, y la campana y la cuenta de la cabecera, muestran «Esta función aún no está disponible.». Afecta a 2.6, 2.9, 3.1.3, 3.1.4, 3.4.6, 3.7.1 a 3.7.5, 7.2 y 7.7.
- `hasBin` va fijo en `false`, así que la Papelera no aparece.

## Resultado

| Sección | iPhone | Edge | Chrome | Fallos abiertos |
|---|---|---|---|---|
| 1. Instalar | ☐ | ☐ | ☐ | |
| 2. Cuenta | ☐ | ☐ | ☐ | |
| 3. Flujos | ☐ | ☐ | ☐ | |
| 4. Sin red | ☐ | ☐ | ☐ | |
| 5. Dos teléfonos | ☐ | | | |
| 6. Respaldo | ☐ | | | |
| 7. Accesibilidad | ☐ | ☐ | ☐ | |

Corrida por: ______ · Fecha: ______ · Versión instalada (Más › Ayuda): ______
