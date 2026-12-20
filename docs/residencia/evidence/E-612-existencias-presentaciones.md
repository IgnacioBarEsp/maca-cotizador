# E-612 · Existencias y compras por presentación

[#612](https://github.com/IgnacioBarEsp/maca-cotizador/issues/612) · [F-20 y P-109](../ux/10-flujos.md).

Compras y recuento usan la misma identidad de insumo, unidad y presentación. Una clave previa al cambio conserva sus propias existencias y reservas. Los renglones congelados conservan cantidades, unidad y precio.

## Verificación local

- 55 pruebas de `purchases117.test.ts`, `shelfStore117.test.ts` y `additions117.test.ts` con tipado correcto. Dos presentaciones con etiqueta y unidad iguales se distinguen por nombre de tamaño y color sin compartir saldo.
- Tres pruebas de `addition-catalog117.test.ts` verifican la identidad en adicionales nuevos. Un adicional anterior sin presentación sigue usando su clave anterior.
- Los recuentos por presentación no se abren a versiones anteriores del taller. [#615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615) ensaya la vuelta a otro lector que conserva las claves mixtas.

## Revisión visual

| Revisión visual | Comprobación |
| --- | --- |
| Elegido por delegación | P-109, ajuste de la etiqueta junto a la unidad que ya usa Compras. |
| Huecos | Mostrar la presentación y el calificador en el renglón donde se anota el saldo. |
| Alcance | Conserva flujo de recuento, posición de controles y el cálculo de Compra. |
| Símbolo | La distinción entre presentaciones se lee en el nombre del renglón y su etiqueta accesible. |
| Familia | Se conservan filas, fuentes y color de Compras v1.17. |

## Recorrido en navegador

Edge en PC y WebKit móvil completaron Más → Compras → Todos → Anotar lo que tengo. Dos paquetes con el mismo nombre y unidad mostraron nombres accesibles distintos. Cambiar el saldo de uno conservó el otro y ajustó solo su faltante. Tras recargar se conservaron ambos. El recuento al 200 % permite bajar por las filas y guardar. Se incluyeron claves legadas.

- Edge · [recuento](../ux/propuestas/existencias-presentaciones-612/edge-count.png), [faltantes](../ux/propuestas/existencias-presentaciones-612/edge-purchases.png) y [recarga](../ux/propuestas/existencias-presentaciones-612/edge-reloaded.png).
- WebKit · [recuento](../ux/propuestas/existencias-presentaciones-612/webkit-count.png), [faltantes](../ux/propuestas/existencias-presentaciones-612/webkit-purchases.png) y [recarga](../ux/propuestas/existencias-presentaciones-612/webkit-reloaded.png). WebKit ignora `interactive-widget`. Este aviso no impidió completar el flujo.

La revisión independiente cerró sin Blockers o Majors. Si cambian talla, color o costo entre la carga y el guardado, el conteo exige revisar sin alterar saldos. Tallas y colores distinguen las filas aunque la etiqueta de paquete sea igual. iPhone físico diferido por Ignacio.

OpenSpec estricto 46 PASS. Constructor, OPSX y sincronía correctos. Doctor 14 PASS y cero FAIL. Pruebas de residencia 45 PASS. Se confirmó conservar existencias anteriores y separar los nuevos recuentos. El deshacer restaura solo la presentación contada. La activación y reversión con la copia desplegada se verifican en #615.
