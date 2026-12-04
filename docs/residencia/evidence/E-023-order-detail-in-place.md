# E-023. Detalle del pedido en el lugar

Cambio asociado a [#165](https://github.com/IgnacioBarEsp/maca-cotizador/issues/165) (`order-detail-in-place`). Corte anterior a la implementación: `3a30373`, con 477 pruebas Vitest y 9 Node de App y 107 de Shared; DoR 13/13. La alternativa A y P1–P6 se aprobaron el 1 de diciembre de 2026. Todas las capturas y recorridos usan datos ficticios y la [foto demo de rosas pastel](../../../landing/assets/fotos/demo-rosas-pastel.webp).

## Inventario de acciones antes y después

| Acción | Entrada en el corte | Entrada después del cambio |
| --- | --- | --- |
| Avanzar estado | Botón del estado vigente | Acción de texto junto al estado |
| Anotar anticipo | Botón principal si falta anticipo | «Anotar anticipo» despliega importe y forma en el pedido |
| Continuar sin anticipo | Botón y pantalla aparte | Acción de texto y motivo en el lugar |
| Anotar y anular pago | Panel aparte con anillo y segmentos | Panel en el pedido con importe subrayado, filas con check e historial |
| Confirmar entrega | Botón y panel aparte | Panel junto al estado, con domicilio visible en envío |
| Cancelar pedido | «Otras acciones» y panel aparte | Fila roja de texto y confirmación en el lugar con filas de acuerdo |
| Volver a un estado anterior | «Otras acciones», lista y panel aparte | Acción de texto, lista con check y motivo en el lugar |
| Comprobante | Botón que abre el comprobante | Comprobante del pedido |
| Ver en agenda | «Datos del envío o recolección» | «Datos del envío o recolección» |
| Consultar receta | Desplegable «Receta del ramo» | Desplegable «Receta del ramo» |

## Verificación automática y en Edge

El [recorrido reproducible](../../../product/app/scripts/test-order-detail.mjs) ejecuta las pantallas reales con catálogo y pedidos ficticios en memoria y la red saliente bloqueada.

| Validación | Resultado |
| --- | --- |
| App | PASS · 46 archivos, 483 pruebas de Vitest y 9 de Node, `typecheck` PASS |
| Shared | PASS · 11 archivos, 107 pruebas, `typecheck` PASS |
| OpenSpec local estricto | PASS · 18 de 18 |
| Project OS, residencia y diseño | PASS · `project-os:check`, `residency:state:test`, `design:test` y contrato visual |
| Edge a 360 × 800 y 320 × 560 | PASS · 0 errores de consola; identidad, respaldo de modelo ausente, saldo, 3 movimientos y apertura a 5, pago y anulación, teclado en radios, ambas formas de Atrás bloqueadas en escritura, fallo con importe conservado, anticipo, envío con domicilio, recolección sin destinatario adicional, cancelación, corrección, comprobante, agenda y ancho de 320 px sin desborde |
| Lote Android físico / emulador | SKIP · lote diferido por decisión de Ignacio (deuda menor registrada para el siguiente lote de QA en `maca_qa` / S21) |

Capturas de 360 × 800 con datos ficticios: [en reposo](E-023/reposo.png), [pago](E-023/pago.png), [entrega](E-023/entrega.png), [cancelación](E-023/cancelacion.png) y [corrección](E-023/correccion.png).

## Revisión adversarial (código y diseño)

La revisión independiente cubrió ambas mitades antes del cierre:

- **OpenCode (primera revisión):** detectó que cerrar el panel al guardar un pago ocultaba «Pago anotado.» y que «Datos del envío» quedaba inaccesible con la entrega abierta. Ambos hallazgos se corrigieron y verificaron en Edge.
- **Revisión de cierre (código + diseño):** detectó cinco ajustes mayores que se corrigieron antes de archivar:
  1. `OrderPayments.tsx` omitía `emphasis="amount"` en el importe del pago (impedía la tipografía serif de 37 px del prototipo A).
  2. `OrderOutcome.tsx` cambiaba `Confirmar cancelación` a texto azul en vez de contorno rojo (`variant="danger"`), y `OrderDetail.tsx` mostraba «Cancelar pedido» en azul en lugar de rojo de peligro.
  3. `OrderDetail.tsx` mostraba «+» en tinta azul sin divisores en «Anotar pago» en lugar de signo dorado y filetes alineados con la casa, y `goNext()` no cerraba un panel previo al avanzar de estado.
  4. `OrdersComponents.test.ts` y `designContract.test.ts` carecían de prueba de respaldo con modelo de catálogo renombrado/ausente, aserciones de `emphasis="amount"` / `variant="danger"` y controles negativos de ancestros sin recuadro en el saldo (P1).
  5. Las capturas iniciales de `pago.png` y `cancelacion.png` estaban recortadas y las señales previas usaban `glm-4.6v-flash` con alucinaciones; se reencuadraron todas las capturas, se evitó foco residual en `entrega.png` y se corrió `google/gemma-4-12b-qat`.

## Autoauditoría del paso 5

| Medida | Observación a 360 × 800 |
| --- | --- |
| Paso 0 (`¿Se arregla con el dato?`) | No: el problema eran seis paneles aparte, dos eyebrows y un exceso de bloques desplegados. El modelo mental (E-017, #123): al entregar, la florista abre el pedido para ver qué ramo es, para quién y cuándo, cuánto falta cobrar y qué sigue. |
| Elementos visibles | 11 en reposo: regreso, título, clienta y folio, foto, estado y «Marcar entregado», saldo, «Anotar pago», entrega, «Datos del envío», historial (un bloque con «Ver los 5 movimientos») y «Receta del ramo» (con «Cancelar pedido» al pie al desplazar). Un solo panel editable abierto a la vez. |
| Líneas de ayuda y de propósito | 0 líneas de ayuda y 0 líneas de propósito. |
| Momentos dorados | 0 superficies doradas en reposo (P1 deja el saldo sobre el fondo crema); glifo `+` en tinta dorada (`#755B00`, 5.73:1). |
| Tarjetas, píldoras, eyebrows o datos repetidos | 0 tarjetas de saldo sin interacción, 0 píldoras/chips/eyebrows/segmentos (P2 con check de tinta) y 0 datos repetidos. |
| Prueba del recién llegado | SKIP · pendiente de sesión presencial con una florista del taller. |
| Prueba en frío (`google/gemma-4-12b-qat`) | PASA en [reposo](E-023/reposo.png.frio.json) (reconoció ficha del pedido, saldo, historial y que «Marcar entregado» cambia a Entregado) y PASA en [entrega](E-023/entrega.png.frio.json) (reconoció registro de entrega y «Confirmar entrega»). LM Studio descargado tras la corrida (`lms unload --all`). |
| Primer vistazo (`google/gemma-4-12b-qat`) | PASA en [reposo](E-023/reposo.png.frio.json) (`zonas: [0, 1, 0]`: foto, saldo `$480.00` y línea superior; la acción queda fuera) y PASA en [entrega](E-023/entrega.png.frio.json) (`zonas: [0, 0, 2]`: foto, número abajo a la derecha y saldo `$480.00` antes que «Confirmar entrega»). |
| Tamaños de texto | Tokens aprobados: título 28/33 (`display`), estado 18/24 (`heading`), saldo 32/38 (`bigPrice`), importe 37/46 (`amountInput`), cuerpo 15/22 (`body`), detalle 13/19 (`small`), acción 15.5 (`button`). Ninguno inventado. |
| Contraste 4.5:1 y 3:1 | Sobre crema `#F5F1EA`: tinta `#2E4A63` 8.20:1, texto `#4A4A4A` 7.87:1, azul `#4A6D8C` 4.84:1, gris `#5E6873` 5.04:1, dorado `#755B00` 5.73:1, peligro `#9B2C2C` 6.68:1 y subrayado `#BEC7CC` / `#755B00` al enfocar. |
| Objetivos de 48 px | PASS · medidos en Edge (`Marcar entregado`, `Anotar pago`, `Cancelar pedido`, `Confirmar cancelación`, filas con check y regreso). |
