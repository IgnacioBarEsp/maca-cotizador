## Context

**Paso 0 del protocolo 08:** no se arregla con un dato ni con un nombre. El detalle del pedido no tiene un valor equivocado; lo que falla es la composición, y el arnés no la mide.

**Lo que comparten las 6 pantallas de la vara** (Ayuda, Preferencias, Calcular porcentaje, Precios y descuentos, Clientes y la ficha de la clienta), medido en la ola 1 de #208:
- un solo título;
- pocos estilos de letra, como los percibe el ojo;
- pocas líneas divisorias;
- acciones agrupadas que se explican solas.

El detalle del pedido, en cambio, tiene 6 estilos, 8 líneas y 3 títulos de sección en la primera pantalla. La prueba en frío lo pasó porque el modelo lee el título y los datos y acierta el propósito aunque la pantalla sea ruido.

## Goals / Non-Goals

**Goals:**
- Que cualquier agente mida el ruido de una pantalla o de un recorrido con un comando versionado y lo compare con la vara.
- Que el protocolo 08 y el gate de archivo pidan esa medida, como señal y no como compuerta.

**Non-Goals:**
- Rediseñar las pantallas ruidosas (fase C de #127).
- Medir dentro de los recorridos versionados de `product/app/scripts`.
- Cambiar `designContract.test.ts`, `landing/` o los espejos de `.project-os/`.
- Versionar las capturas de la vara, que son privadas.

## Decisions

- **D1. La parte pura va aparte del navegador.**
  - `noise.mjs` cuenta los estilos percibidos, calcula el umbral, da el veredicto y arma el reporte. No toca el DOM, así que `node --test` la prueba sin navegador.
  - `noise-page.mjs` trae `measureNoise`, la función que corre dentro de la página, y `measureUrls`, que abre Edge sin interfaz por el protocolo de DevTools con el `WebSocket` de Node. No agrega dependencias.
  - `measureNoise` no usa nada de fuera de su cuerpo, así que un recorrido de Playwright la puede pasar tal cual a `page.evaluate`.
- **D2. La medida es la de la ola 1, sin cambios.** Se cuenta lo que se ve sin desplazar y sin la barra de pestañas de abajo:
  - **estilos:** cada familia y peso de letra en una de cuatro bandas de tamaño (pequeña < 14.25 px, cuerpo < 17.5 px, mediana < 24 px, grande). Así 16, 16.5 y 17 px son un solo estilo, como los ve el ojo;
  - **líneas:** bordes superiores o inferiores, y barras de 2 px o menos, de al menos media pantalla de ancho, contadas por altura;
  - **acciones:** botones, enlaces, interruptores, casillas, radios y campos, sin contar los anidados en otra acción;
  - **textos:** elementos con texto propio;
  - **títulos:** encabezados (`h1`, `h2`, `h3` y `role="heading"`): el de la pantalla y los de sección.

  No mira la opacidad ni el eje horizontal: un elemento con opacidad 0 o fuera de la pantalla hacia un lado cuenta. Cambiarlo obliga a recalibrar, así que queda escrito como límite.

  La familia de la app ya trae el peso en su nombre (por ejemplo `PlusJakartaSans_600SemiBold`). Sumar el peso CSS al estilo no cambia la calibración y distingue los pesos en un prototipo HTML.
- **D3. El umbral sale de la vara versionada.** `VARA` guarda las 6 medidas de la ola 1 y el umbral es la mayor de cada medida: estilos 5, líneas 4, acciones 11, textos 21 y títulos 1. Si un recorrido trae las 6 pantallas de la vara, el comando calcula la vara de hoy y avisa si ya no coincide; recalibrar es una decisión que se anota, no automática. Reconoce cada pantalla por su paso, igual o como sufijo `/paso`, con barras de Windows o de Unix; una pantalla repetida cuenta una vez y no completa la vara.
- **D4. Veredicto.** Una pantalla que pasa el umbral en 2 medidas o más sale FALLA (ruidosa); con 0 o 1, PASA. Son las mismas palabras de la prueba en frío, para que la fila del gate se lea igual. El comando sale con código 0 en los dos casos: es una señal. Sale con 2 cuando hay SKIP (sin Edge, una página en blanco sin textos ni acciones, o un recorrido sin filas) y con 1 ante un error; nunca convierte un SKIP en PASA. Una pantalla que pasa el umbral en una sola medida sale PASA, pero el reporte la marca aparte para que se mire.
- **D5. Protocolo 08.** Cada regla nueva quita o aclara otra:
  - paso 1: «presupuesto» pasa de contarse a ojo a medirse con la vara;
  - paso 2: la frase «suele pasar sola» se reemplaza por «la prueba en frío no basta: manda la vara»;
  - paso 5: fila «Vara (ruido medido)»;
  - el arnés suma el comando y el gate;
  - en la revisión adversarial, una vara en FALLA sin revisar con Ignacio es Major, como la prueba en frío.
- **D6. Gate de archivo solo para lo nuevo.** `validateDesignAudit` exige la fila «Vara» cuando el change se creó desde el 10 de diciembre de 2026 (campo `created` de `.openspec.yaml`), o cuando no tiene una fecha real de calendario. Así no cambian los archivados, que el gate ya no lee, ni los changes `ui` en curso con una fecha anterior legible, como el de #208. La fila tiene que estar en la tabla de la autoauditoría (su primera celda dice «Vara»), traer las 5 medidas y valer con PASA, o con FALLA y «aceptado por Ignacio»; una mención en prosa no cuenta.

## Risks / Trade-offs

- **La calibración depende de una exportación de la app.** Si cambian las pantallas de la vara, el umbral queda viejo. Mitigación: el aviso de D3.
- **Un umbral estricto puede empujar a quitar datos útiles.** Mitigación: es una señal, y una FALLA se acepta con su razón.
- **Pasar la vara no hace buena una pantalla.** El protocolo lo dice junto a la señal.
- **La fecha de `.openspec.yaml` se puede editar.** Aceptado: el gate es una señal más, y la fecha sale sola de OpenSpec.
- **El protocolo de DevTools cambia con Edge.** Mitigación: la prueba de integración con Edge corre cuando Edge existe, y sin Edge queda SKIP.

## Migration Plan

No hay datos que migrar. Rollback: revertir el PR.
