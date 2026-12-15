## Why

El catálogo es donde la florista busca un ramo para cotizar y corrige el precio de un insumo. Hoy se dibuja con el kit viejo: la tarjeta da un precio sin decir que es de un tamaño, los insumos llevan un cuadro con la inicial que no dice nada y empuja «c/tallo» a un tercer renglón, lo no disponible va al 65 % de opacidad (3.60:1) y lo archivado no tiene dónde verse. El equipo de diseño (Fable de líder, por delegación de Ignacio) aceptó como especificación los prototipos `p6-catalogo.html` y `p6-insumos.html` con las correcciones de `VEREDICTO-LOTES-5-6.md` §R3.

Issue: [#413](https://github.com/IgnacioBarEsp/maca-cotizador/issues/413). Galería: P-54 en `docs/residencia/ux/11-galeria.md`.

## What Changes

- `CatalogScreen.tsx`: Ramos e Insumos sobre el sistema base, dentro de `SystemProvider` con `EDITOR_SCHEME`. Ramos en rejilla de dos columnas con foto 4:5 y sustituto «Sin foto»; «Desde $X» para varios tamaños; esqueleto; vacío con una acción; «Archivados (N)» al final con su hoja y «Restaurar»; archivar con «Deshacer» de 5 s. Insumos en filas de dos renglones sin el cuadro de la inicial, lo no disponible con texto pleno y la palabra «No disponible», «Mostrar lo que no está disponible» y «Cargar desde Excel». Botón flotante «+ Ramo» o «+ Insumo».
- Nuevo insumo y Editar insumo en una hoja del sistema, con el precio por pieza calculado y el aviso de cuántos ramos cambian de precio.
- Lógica pura del catálogo en un módulo con pruebas; contrato de diseño P-54 sin estilos propios.
- `scripts/capturar-catalogo.mjs`: capturas en Edge a 360 × 800 en Día, Noche y 200 %.
- `product-experience`: requisito nuevo «Catalog and materials on the base system».

## Non-goals

- Ficha del ramo y nuevo ramo (PR B, P-55) y clientas (PR C, P-56).
- Escritorio de catálogo y encender Noche en la app (lote 7).
- Cambiar precios, la regla o el dominio del catálogo.

## Rollback

Revertir el PR: el catálogo vuelve al kit viejo. Sin migración de datos.

## Risks

- P-53 cambia la forma del sistema base a la vez; el catálogo solo usa componentes y tokens del sistema y el contrato de diseño falla si escribe colores, radios o fuentes a mano.
- La ficha del insumo pasa de pantalla a hoja: ningún campo que hoy existe puede perderse.
