# Guardado y cambio de cuenta en Edge · [#447](https://github.com/IgnacioBarEsp/maca-cotizador/issues/447)

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-56 A-R2](../ux/11-galeria.md), ajuste local de P-19 B en Guardado. |
| Huecos y distancia | Apilar las acciones bajo cada registro mantiene «Ya lo capturé» encima del borrado y junto a su dato. |
| Alcance de los patrones | Conservar las acciones de texto, el regreso a Cuenta, la escritura al salir y Deshacer. |
| Símbolos | Se mantiene la flecha de regreso con nombre accesible. Las dos acciones dicen qué hacen. |
| Familia | Excepción local al título de 28 de [08](../ux/08-protocolo-de-diseno.md). Serif de 22 del sistema #416, acciones sans y colores del sistema de Clientas y Precios. |

## Antes

Recorrido con datos ficticios sobre 5d049536 tras adaptar la ruta. En 360 × 800 al 100 % ambas acciones comparten línea. En 320 × 640 al 200 % la última letra de Guardado cae sola y el folio y el importe de los botones rebasan el borde. Capturas locales en `447-antes/recuperado-{ancho}-{escala}.png`. Se conservan los pasos del flujo.

La primera ronda pasó los recorridos pero introdujo un tamaño directo de 28. El contrato vigente de #416 exige los cinco tamaños del sistema. A-R2 reutiliza la serif de 22 en Guardado con toda la ampliación del dispositivo. Se conserva el título estándar en otras vistas.

## Después

- Cambio de cuenta y recuperación en Edge. PASS, 36 casos y contenedor (37/37). Con `MACA_ACCOUNT_SWITCH_CAPTURE_DIR` y `MACA_PLAYWRIGHT_MODULE`, ejecutar `node --test scripts/test-account-switch.mjs` desde `product/app`. Se verificaron máscaras, contraseña, foco, cancelación, salida con operación pendiente, Deshacer, ocultar y volver a mostrar. Los dos diálogos de borrado exponen la pregunta en el propio rol.
- Retención y borrado en Edge. PASS, tres casos y contenedor (4/4). Con `MACA_RETENTION_CAPTURE_DIR` y el mismo módulo, ejecutar `node --test scripts/test-device-retention.mjs`. Exportación aislada, sesión real de la app con servidor ficticio, IndexedDB cifrado. Sin conexión conserva el cambio. Al reconectar se rechaza por retención y se retira el dato. Se verifica la revocación tras recarga y la cancelación y confirmación de Olvidé mi clave.
- Capturas locales regenerables en `447-ac-captures`, prefijos `recuperado`, `p19b-pedido`, `p19b-pago`, y `447-ret-captures`. En 320 × 640 y 360 × 800, al 100 % y 200 %, se leen título, folio e importe. Margen 20, controles de al menos 48 y contraste de texto mínimo medido de 6.07 en Día. Las acciones conservan orden y foco.
- Revisión independiente de código y diseño. Major corregido al llevar el nombre del panel al diálogo web. Minor de capturas resuelto al desplazar la vista a las acciones. Minor de cobertura del almacén `aside` en la prueba de retención. El recorrido no siembra apartados. D-053 los comprueba en `product/app/src/shell/useSession.test.ts`. Sin Blocker ni Major pendiente.
- No se probó hardware ni un lector físico. La comprobación automatizada usa roles, nombres, foco y tamaños en Edge. Solo se usaron datos sintéticos. Sin cambios de permisos, cuentas reales ni carga privada.
