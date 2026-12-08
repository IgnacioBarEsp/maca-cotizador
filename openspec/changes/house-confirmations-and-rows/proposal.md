## Why

El 8 de diciembre de 2026, durante #120, Ignacio fijó la regla de hegemonía: nada de cajas blancas ni de píldoras genéricas. Catálogo B ya la cumple. Fuera de Catálogo B quedaban 18 `Button` secondary, 8 `Button` danger y 20 `Notice` warn con forma de caja. Ignacio eligió «1. C · 2. C · 3. B» en la ronda 1, el 8 de diciembre de 2026.

Issue de origen [#201](https://github.com/IgnacioBarEsp/maca-cotizador/issues/201). Cierra la excepción de deuda `debt-a16598c0c5c8` (D-10 de #120).

## What Changes

- Una ventana de confirmación de la casa (`ConfirmWindow`), hermana de la ventana de la foto. Vela la pantalla, nace del control que la abrió y se cierra al tocar fuera, con atrás o con Escape.
- En la ficha del ramo, salir con cambios abre la ventana desde «‹ Catálogo» con «Descartar cambios» y «Seguir editando». «Borrar este ramo» pasa a texto rojo y abre la ventana hacia arriba con «Sí, borrar «nombre»» y «Dejar de ofrecerlo».
- «Quitar», en la línea de receta abierta, pasa a texto rojo con la acción de texto de la casa (`TextAction`). Esa acción pasa al kit desde la ficha del insumo.
- Unas filas de la casa (`ActionRow` y `ActionRows`) reemplazan los `Button` secondary y danger de Ajustes, Tu cuenta y este teléfono, Cargar desde Excel, Precios y descuentos, Pedidos, los pagos por revisar, la cancelación del pedido, la conversión a pedido y «Olvidé mi clave».
- El `Notice` warn pasa a una línea de texto en dorado oscuro, sin fondo, en toda la app.
- El contrato de diseño agrega la regla de #201 con mutaciones negativas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience` agrega que las confirmaciones, las acciones secundarias y los avisos fuera de Catálogo conservan la forma de la casa.

## Impact

Superficies de documentación e interfaz: `product/app/src/ui/kit.tsx`, `RamoScreen.tsx`, `InsumoScreen.tsx` (solo importa `TextAction` del kit), `AjustesScreen.tsx`, `DeviceScreen.tsx`, `ImportScreen.tsx`, `SettingsScreen.tsx`, `OrderOutcome.tsx`, `OrderPayments.tsx`, `OrdersScreen.tsx`, `OrderWizard.tsx` y `shell/Root.tsx`. También cambian el contrato de diseño, las pruebas de componentes y los recorridos de Edge que nombraban «Salir sin guardar». No cambian `product/shared`, el Worker, D1 ni las dependencias.

La evidencia se registra en [E-036](../../../docs/residencia/evidence/E-036-house-confirmations-and-rows.md). Para retroceder, se revierte el commit de la interfaz: no hay datos ni contratos que migrar.
