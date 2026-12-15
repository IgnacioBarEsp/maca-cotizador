# E-081 · Lote 1: la app dice la verdad sobre dinero y guardado (P-44)

Issue [#399](https://github.com/IgnacioBarEsp/maca-cotizador/issues/399), change [`fix-lote1-verdad`](../../../openspec/changes/archive/2026-12-15-fix-lote1-verdad/proposal.md) y PR [#402](https://github.com/IgnacioBarEsp/maca-cotizador/pull/402).

El detalle por hallazgo, con `archivo:línea` y la prueba que falló antes de cada arreglo, está en la [lista V del lote 1](../ux/propuestas/aspecto-general/V-LISTA-LOTE1.md). Los pares de antes y después y la prueba de humo están en el [README del lote](../ux/propuestas/aspecto-general/lote1/README.md).

## Revisiones

- **Veredicto de Fable y primera revisión de Astra:** 5 Blocker y 9 Major, todos atendidos.
- **R2 de Fable y R2 de Astra:** resueltas.
- **R3 de Reemplazo Astra sobre `f2e15180`:** el Major 2 y los Minor R, S y T, resueltos.
- **QA del PR sobre `1a970b5f` (R4):** 0 Blocker y 0 Major. Las respuestas de Fable se aplicaron en el cierre: aviso fijo de relectura, historial sin cifras («El historial se ve al volver a leer el pedido.»), la causa bajo cada botón apagado y el aviso en la agenda.

### Revisión visual

Las respuestas de la mitad de diseño de las revisiones, contrastadas con 08 y con la galería.

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-44, variante única de la especificación del equipo (Fable, líder), registrada en la [galería](../ux/11-galeria.md). |
| Huecos y distancia | No hay huecos nuevos. Cada línea nueva va pegada a lo que explica: la causa bajo su botón apagado, «Saldo por leer» en el sitio del monto y el aviso fijo arriba de lo que podría estar viejo. |
| Alcance de los patrones | Un solo componente nuevo, `StaleViewNotice`: el `Notice` de siempre con un botón `outline`. Aparece únicamente mientras la sesión tiene una lectura pendiente. |
| Símbolos | No hay íconos nuevos. «Sin conexión» lleva la nube y la palomita queda solo para «Guardado». Los textos son los que decidió Fable: «Volver a leer» y «Volver a leer el pedido». |
| Familia | La misma: `Notice` en tono `warn`, `Body` gris para las causas y ningún color ni peso nuevo. |

## Pruebas

Sobre `2e15008d` (15 de diciembre de 2026):

- vitest: app 1416 de 1416 y shared 337 de 337; tsc sin errores.
- Prueba de humo: 26 de 26 PASS con código de salida 0. Con `MACA_HUMO_FALSO=1` termina con código 1.
- Recorridos Edge: pasaron order-detail, order-receipt, lock-sheets, payment-recovery, special-flow y order-conversion. En rondas anteriores pasaron además quote-editor, price-flow, settings-routes, device-retention, quote-entry, account-roles y carry-local.
- SKIP: teléfono físico con inset real, lector de pantalla y sincronización entre dos teléfonos.
