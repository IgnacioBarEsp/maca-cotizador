Originating issue: [#110](https://github.com/IgnacioBarEsp/maca-cotizador/issues/110). It also closes [#42](https://github.com/IgnacioBarEsp/maca-cotizador/issues/42) (reopened because the photos were missing).

Dependencias: ninguna abierta.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Las horas están dentro de #34 y #42.

## Why

El 14 de noviembre Ignacio rechazó la interfaz del bloque C4:
- no usaba el logo, los colores ni las letras de MACA;
- hablaba como sistema («factor», «multiplicador», «vínculo»);
- no tenía fotos;
- abría en una lista de materiales.

El deck que se entregó a MACA prometía otra cosa, y así las usuarias no la usarían. Ignacio aprobó el [plan de experiencia](../../../../docs/residencia/ux/05-plan-de-experiencia-maca.md) y el 26 de noviembre eligió la dirección B, «Marca del logo».

## What Changes

- **Decisiones:**
  - **D-045:** el deck y el prototipo alfa son la verdad visual del producto.
  - **D-046:** dirección B.
- **Plan de experiencia versionado:**
  - visión;
  - problemáticas;
  - filosofía y glosario;
  - movimiento;
  - anti «AI slop»;
  - definición de terminado de experiencia.
- **Sistema de diseño en la app:**
  - tokens de color, letras incluidas (Libre Caslon Text y Plus Jakarta Sans), espaciado y movimiento;
  - el logo de MACA como marca y como icono de la app;
  - iconos con texto, flores del deck como ilustración y componentes;
  - una prueba automática de vocabulario.
- **Navegación nueva:** Cotizar (inicio), Catálogo y Más. La barra de marca muestra un estado de guardado en palabras simples.
- **Catálogo rediseñado:**
  - ramos con foto y precio al 100 %;
  - «¿Qué lleva este ramo?» con − y +;
  - tamaños;
  - flores e insumos agrupados;
  - «Mis precios», «Cargar mi lista de Excel» y «Este teléfono y tu cuenta»;
  - entrada con clave secreta.
- **Fotos de ramos:**
  - se comprimen en el dispositivo (WebP, o JPEG en iPhone) a 400 KB como máximo;
  - se guardan cifradas en el almacén local;
  - se suben con `PUT /api/v1/images/:key` a Workers KV y se descargan con `GET`, ambas con la credencial del dispositivo.

## Capabilities

### New Capabilities

- `product-experience`: contrato de la experiencia de MACA. Define:
  - la verdad visual;
  - el lenguaje de florería verificado;
  - la navegación con cotizar como inicio;
  - la marca;
  - la accesibilidad y el movimiento.

### Modified Capabilities

- `product-catalog`: agrega las fotos de los ramos y su sincronización entre los dos dispositivos.

## Impact

- **Código:** `product/app` (interfaz, sesión, transporte de fotos), `product/server` (endpoint de fotos), `product/shared` (dos códigos de error).
- **Dependencias nuevas:**
  - `expo-font`, `react-native-svg`, `expo-image-picker` y `expo-image-manipulator` (MIT);
  - `@expo-google-fonts/libre-caslon-text` y `@expo-google-fonts/plus-jakarta-sans` (MIT, con letras OFL).
- **Datos:** el campo `photoKey` del ramo ya existía en el diccionario (D-044); no hay migraciones.
- **Rollback:** revertir el PR. La interfaz anterior vuelve sin cambios de datos, y las fotos en KV quedan sin uso.
- **No objetivos:** el cotizador, las cotizaciones y los pedidos (siguiente change); cargar el catálogo real; cambiar el protocolo o el motor de precios.
