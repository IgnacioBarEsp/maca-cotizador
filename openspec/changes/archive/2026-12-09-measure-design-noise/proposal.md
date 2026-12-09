## Why

El 9 de diciembre de 2026 Ignacio comparó la ficha de la clienta (buena: clara, coherente, una sola tipografía) con el detalle del pedido (mala: ruido, varios estilos de letra, muchas líneas, y no se entiende qué es ni qué hacer). El detalle había pasado el contrato de diseño y la prueba en frío con IA local. Pidió arreglar el arnés, los contratos y las instrucciones para que una pantalla así no vuelva a pasar.

El arnés falló por tres razones:
- el contrato revisa vocabulario (sin cajas, sin píldoras, filas de la casa) y no gramática;
- el presupuesto de 12 elementos estaba escrito, pero nadie lo medía;
- el protocolo 08 dice que una pantalla con datos propios «suele pasar sola» la prueba en frío, y así pasó el detalle del pedido.

La ola 1 del alma (#208) escribió una medida privada de ruido y la calibró con las 6 pantallas de la vara. Este change la vuelve oficial antes del rediseño de flujos (fase C de #127), para que cada prototipo nuevo se mida con ella.

Issue de origen [#214](https://github.com/IgnacioBarEsp/maca-cotizador/issues/214).

## What Changes

- **`npm run design:noise`** (`scripts/design/noise.mjs`):
  - mide en 360 × 800 cinco cosas: estilos de letra percibidos, líneas divisorias, acciones, bloques de texto y títulos de sección;
  - compara cada pantalla con el umbral calibrado con la vara (estilos 5, líneas 4, acciones 11, textos 21, títulos 1);
  - una pantalla que pasa el umbral en 2 medidas o más sale FALLA (ruidosa).
  - La parte pura y la medida en el navegador van en módulos aparte (`noise.mjs` y `noise-page.mjs`), con pruebas `node --test`.
- **Protocolo 08:** el presupuesto se mide; la señal «Vara»; la prueba en frío no basta en pantallas con datos propios; la fila «Vara (ruido medido)» de la autoauditoría; y el comando en la sección del arnés.
- **Aprendizajes:** la lección «Las piezas de la casa no hacen una pantalla de la casa».
- **Gate de archivo:** un change con superficie `ui` creado desde el 10 de diciembre de 2026 no se archiva sin la fila «Vara» en su evidencia. Los archivados y los que ya estaban en curso no cambian.
- **Hook de Claude Code:** el recordatorio de diseño nombra la vara.

## Capabilities

### New Capabilities

- `design-harness`: el arnés de diseño mide el ruido de cada pantalla contra la vara y lo registra como señal.

### Modified Capabilities

Ninguna.

## Impact

Superficie de documentación:
- `scripts/design/`: `noise.mjs`, `noise-page.mjs`, `noise.test.mjs` y el recordatorio de `hooks.mjs`;
- `scripts/check-residency-state.mjs` y su prueba;
- `package.json`: el comando `design:noise` y la prueba en `design:test`;
- `docs/residencia/ux/08-protocolo-de-diseno.md` y `09-aprendizajes-121.md`.

No cambian la app, `landing/`, `.project-os/` ni las dependencias. Para retroceder, se revierte el PR.

La evidencia se registra en [E-043](../../../../docs/residencia/evidence/E-043-measure-design-noise.md).
