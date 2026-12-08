## Why

Con el texto del teléfono al 200 % y una pantalla de 320 px, la barra inferior, los modos de Cotizar, el total de la vista previa y el título «Catálogo» parten palabras por sílabas. El recorrido de Catálogo B dejó además la cuadrícula en el 36 % del alto en 320 × 560 ([E-034](../../../docs/residencia/evidence/E-034-catalog-tabs-grid.md)). Ignacio eligió la alternativa A, «casa simple, una línea», el 8 de diciembre de 2026.

Issue de origen [#190](https://github.com/IgnacioBarEsp/maca-cotizador/issues/190).

## What Changes

- Las cinco pestañas de la barra inferior conservan icono y nombre en una línea. El nombre crece como máximo a 1.2×: `maxFontSizeMultiplier` en Android y el mismo tope con CSS `min()` en la web.
- Con `fontScale ≥ 1.5` (`LARGE_TEXT`, el valor de #166), cada modo de Cotizar pone la foto arriba y el título a todo el ancho. El chevron del modo que abre queda junto a la foto.
- Con `fontScale ≥ 1.5`, el total de la vista previa apila «Total», el precio y la vigencia.
- Con el mismo tope de la A, el precio del total crece como máximo 1.2×, como las pestañas, y el título «Catálogo» como máximo 1.5×, para quedar en una línea en 320 px.
- Una escala de texto compartida (`useTextScale`) para Android y la web. En la web, esas piezas usan `rem`, así que Edge reproduce el 200 %. Catálogo deja su sonda propia y usa la compartida.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience` agrega que el texto ampliado no parte palabras en la barra inferior, los modos de Cotizar, el total de la vista previa y el título de Catálogo.

## Impact

Superficies de documentación e interfaz: `product/app/src/ui/textScale.ts`, `kit.tsx`, `HomeScreen.tsx`, `QuoteShareScreen.tsx`, `CatalogScreen.tsx` y `OrderWizard.tsx` (solo importa la constante compartida). También cambian las pruebas de componentes, el contrato de diseño y tres recorridos de Edge con un ayudante común. No cambian `product/shared`, el Worker, D1 ni las dependencias.

La evidencia se registra en [E-035](../../../docs/residencia/evidence/E-035-large-text-one-line.md). Para retroceder, se revierte el commit de la interfaz: no hay datos ni contratos que migrar.
