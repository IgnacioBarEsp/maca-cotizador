## Why

Más enumera Ajustes del taller y Personas del taller sin destino conectado en la web v1.17. Una administradora no puede desde la web elegir si un navegador entra sin cuenta, vaciar o recuperar una lista entera, elegir cuándo se descuentan los insumos ni aprobar, cambiar permisos, quitar o devolver el acceso de otra persona.

## What Changes

- Abrir Ajustes del taller desde Más con las secciones de v1.17 en orden: «Apariencia», «Acceso», «Datos del taller», «Compras» y las filas de Reglas y precios y Preferencias. «Acceso» y «Datos del taller» solo para administradoras.
- «Datos del taller» mueve en lote a la Papelera de #555 todos los ramos, insumos o clientes tras escribir BORRAR, y recupera el último lote tras escribir RECUPERAR, con un id de lote junto a `binnedAt117`.
- «Compras» elige «Descontar flores y insumos» sobre el modo con vigencia de `shelf117`.
- Abrir Personas del taller solo para administradoras con «Por aprobar», «Con acceso» y «Sin acceso», el detalle de permisos y las acciones Aprobar acceso, Guardar permisos, Rechazar solicitud, Quitar acceso y Devolver acceso. Las cuentas quitadas se conservan en `sin_acceso` hasta 90 días para poder devolverles el acceso; una solicitud rechazada se sigue olvidando.
- Anotar «Restablecer registros iniciales» de la demo en `descartadas.md`.

## Capabilities

### Modified Capabilities

- `product-experience` · Ajustes del taller y Personas del taller en la web v1.17.

## Impact

[#557](https://github.com/IgnacioBarEsp/maca-cotizador/issues/557), que depende de la Papelera [#555](https://github.com/IgnacioBarEsp/maca-cotizador/issues/555). Toca Más, las dos pantallas web, `binBatch117` opcional en clientes, ramos e insumos, y la acción `devolver` con el estado `sin_acceso` en las cuentas del servidor. Fuera de alcance: Seguimiento de pedidos y la consulta pública por folio (SDD propio), Reglas y precios (#549), el contenido de Preferencias (#548), cambiar el modelo de roles o permisos, invitar por enlace y borrar la cuenta propia.
