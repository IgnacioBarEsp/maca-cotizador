# E-042 — Límites de la prueba en frío y del primer vistazo en el sitio del catálogo (#205)

- Fecha: pruebas del 8 de diciembre de 2026; resumen del 9 de diciembre de 2026.
- Issue: [#205](https://github.com/IgnacioBarEsp/maca-cotizador/issues/205). Las pruebas se hicieron en la tanda 2 de
  detalle del sitio del catálogo para clientes (#195).
- Herramienta: `npm run design:cold-open` con Gemma 4 12B (`google/gemma-4-12b-qat`) en LM Studio, en el equipo de
  desarrollo. Las capturas no salieron del equipo.
- Persona simulada: una florista que conoce la tienda pero no la pantalla. Capturas a 360 × 800 en la luz de Día; las de
  «Nosotras», a 390 de ancho. Se hizo una corrida por captura y solo se repitió cuando hubo un error.
- Datos: las capturas muestran fotos de ramos de MACA. Por eso, igual que el informe completo de la tanda, quedan
  fuera de Git, en la carpeta privada de diseño. Este resumen no incluye imágenes ni nombres.

## Caso 1: las dos señales se contradicen

Botón «Cómo llegar» de la sección «Dónde y cuándo». El orden esperado para el primer vistazo era la dirección, luego el
horario y después el botón.

**Ronda 1.**

| Versión | Prueba en frío | Primer vistazo |
|---|---|---|
| Actual: dorado relleno | PASA | FALLA |
| A: contorno de la casa | FALLA | PASA |
| B: relleno con el color de la luz | PASA | FALLA |
| C: contorno compacto con ícono | FALLA | PASA |

- Ninguna versión pasó las dos pruebas.
- Con los botones rellenos, la florista entendió que «Cómo llegar» abre el mapa, pero vio el botón antes que la
  dirección.
- Con el contorno, vio primero la dirección, pero tomó «Cotizar mi envío» como la acción principal.
- Se eligió A y se aceptó su FALLA en frío.

**Ronda 2.** Se repitió porque se eligió quitar la foto de la sección. Las tres versiones van sin foto.

| Versión | Prueba en frío | Primer vistazo |
|---|---|---|
| Actual, con foto | FALLA | FALLA |
| A: dorado, como el actual | PASA | PASA |
| B: contorno de la casa | FALLA | FALLA |
| C: color de la luz | PASA | FALLA |

- Se eligió A, la única versión que pasó las dos pruebas.

## Caso 2: el veredicto depende de la acción esperada que se escribe

- **Filtros de Redes.** La primera corrida usó la acción esperada «filtrar». Fallaron las tres capturas que se
  procesaron, porque la florista respondió «abrir la publicación», que es la acción real de la pantalla. Con la acción
  corregida, las cuatro versiones pasaron la prueba en frío.
- **Sección «Nosotras» en el celular.** La acción esperada era «seguir bajando». La versión actual y dos alternativas
  fallaron porque la florista tocaría los nombres del índice o el botón de WhatsApp. Tocar el índice también es
  correcto: la acción esperada era demasiado estrecha.

## Caso 3: el modelo varía entre corridas

- **Foto de «Dónde y cuándo».** La alternativa A solo cambiaba la foto y conservaba los botones de la versión actual.
  La versión actual pasó la prueba en frío y A la falló. La acción no depende de la foto, así que se registró como
  variación del modelo.
- **Banco de pruebas.** LM Studio respondió con un error 400 en cuatro capturas, que se repitieron una por una.

## Lectura

- Las dos pruebas orientan la elección entre alternativas, pero no la sustituyen. Cuando se contradicen, decide la
  persona que elige el diseño, y la FALLA aceptada queda registrada.
- La acción esperada debe admitir todas las acciones correctas de la pantalla. Una FALLA se lee junto con lo que la
  florista vio primero y con las zonas que reconoció.
- No se midió la repetibilidad: hubo un solo modelo y una corrida por captura. Estas señales no sustituyen la prueba de
  usabilidad con las floristas.
