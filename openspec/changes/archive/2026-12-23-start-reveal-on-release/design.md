## Context
`showDialog3DView` esperaba al resorte que lleva la foto al centro y después creaba el visor, para no trabar el gesto. En un celular, crear el visor, leer el modelo y subir su pintura toma de 0.4 a 1.5 s, y todo ese tiempo quedaba entre soltar y ver la luz.

## Goals / Non-Goals
Que la luz salga al soltar sin trabar el gesto. No se cambia la animación ni los modelos.

## Decisions
1. **Armar antes, no animar mientras carga.** 0.45 s después de abrir la ficha, el visor se monta debajo de la foto (`montarVisor`, `previo`). Se descartó disimular la espera con otra animación: la espera seguía ahí.
2. **`hidden` no cambia.** La clase `is-previo` le da tamaño al visor aunque el contenedor siga `hidden`; `inert` lo saca del teclado y del lector de pantalla.
3. **El 3D viaja con la foto.** Con `is-entrando`, el visor usa el mismo `translate` y `scale` que la foto, así que la luz no espera a que llegue al centro.
4. **Si no está listo, como antes.** Con ahorro de datos, sin red o si jalan antes, se arma al llegar y se avisa «Cargando vista 3D…».
5. **Solo en el celular.** En escritorio no hay gesto que esperar.
6. **El botón va sin relleno,** con los colores de «Ver ramos» (`--k31-sec-linea`, `--k31-sec-tinta`). Con el ramo acercado más de 1.2 veces toma un fondo de papel, porque el texto se perdía sobre las flores.

## Risks / Trade-offs
- Abrir una ficha en el celular trabaja aunque la persona no pida el 3D. El modelo ya se descargaba; ahora también se lee. Con ahorro de datos no se hace.
- Si la persona jala antes de 1 s en un celular muy lento, el gesto se detiene una vez, de 0.2 a 0.3 s. Antes esa pausa caía después de soltar.
