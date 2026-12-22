# Propuesta: portar Clientes del taller a la Web v1.18

## Why

El canon de la Web del taller v1.18 ya está elegido (D-064, P-134) y el HTML v1.18 manda sobre la línea base v1.17 y las guías. Clientes todavía conserva la lista, la ficha, los formularios y el Club de v1.17; esta fase porta esa superficie a los renglones, grupos, acciones, reglas y canje del canon, con validación de teléfono en el camino real del Worker y sin romper fichas, historial, sellos ni sesiones existentes. Issue: [#645](https://github.com/IgnacioBarEsp/maca-cotizador/issues/645).

## What Changes

- Portar la lista y la ficha de Clientes desde el código original saneado de la Faz 2/F11/F12 y los flujos 2, 11, 12 y 24: grupos `Con pedido en curso` y `Las demás`, buscador fijo, próxima entrega, `Resta` en oro, `Cotizar para…`, pedidos, cotizaciones y saldo a favor, con la ficha al lado de la lista desde 1100 px.
- Mostrar `Club Florece` con ocho puntos, `Regalo listo`, `Ver sus sellos`, la explicación de reglas tras `?` y solo los pedidos que sumaron sello; conservar el canje de ocho sellos, entrega, dedicatoria y `Deshacer` antes de entregar.
- Ajustar los formularios de Clientes a cuatro canales (`WhatsApp`, `Instagram`, `Mostrador`, `Teléfono`), conservar al leer los canales legacy y de plataforma, exigir teléfono en `WhatsApp` y `Teléfono` y pedirlo opcional en los demás; la validación se aplica también en el backend por el camino real de sincronización. `Apartar` con seis canales se porta después y no cambia aquí.
- Al detectar un teléfono duplicado, ofrecer la ficha existente sin crear otra ni fusionar automáticamente. Reunir y separar reutilizan el escritor #629 y su `Deshacer`; no se agregan rutas, sellos ni migraciones destructivas.
- Usar `themeStyle117` y `kitWeb` del PR #646, con efectos apagables por preferencia y movimiento reducido. Portar el comportamiento original con pruebas de shell vigente, datos ficticios sin fotos reales y una prueba end-to-end real de cliente→cotizar, alta/dedupe/unión/separación, sellos→canje→deshacer, negativos y texto al 200 %.

## Capabilities

### Modified Capabilities

- `product-experience`: lista y ficha de Clientes v1.18, acciones de la clienta, Club Florece, canje y deshacer, escritorio desde 1100 px, formularios de cuatro canales, duplicados, reunificación #629, accesibilidad, gestos como atajo, movimiento reducido y efectos opcionales.
- `product-data-model`: validación condicional de teléfono por canal en el camino real de escritura y sincronización, conservación de canales y registros legacy sin migración destructiva, y duplicado que ofrece la ficha existente sin fusión automática.

## Impact

Superficie `documentation`, `ui`, `backend-api` y `data-migration-sync`. Toca la Web de Clientes y Club (`product/app/src/ui`, `club`, `quote`, `platform`), la validación compartida (`product/shared/src/domain`) y el camino de sincronización del Worker (`product/server/src`), además de pruebas y fixtures con datos ficticios. Conserva firmas existentes, sesiones y talleres, historial, sellos y canjes; no hay migración destructiva ni fotos reales. Rollback: revertir los cambios de #645 y sus artefactos; los datos existentes quedan intactos y legibles. Fuera de alcance: portar `Apartar` de seis canales, rediseñar el dominio del Club, fusionar fichas automáticamente o cambiar otros módulos.
