# E-629 · Reunir y separar fichas v1.17

[#629](https://github.com/IgnacioBarEsp/maca-cotizador/issues/629) · [F-10](../ux/10-flujos.md) · [P-133](../ux/11-galeria.md).

## Revisión visual

| Revisión visual | Decisión |
| --- | --- |
| Elegido por Ignacio | HTML v1.17 exacto, P-133. Desde Clientes, comparar y reunir o mantener toma dos toques. Separar toma cuatro desde la ficha reunida. |
| Huecos | Poner los datos juntos en Comparar fichas. Fichas reunidas conserva el acceso al historial desde Clientes y la ficha; la confirmación detalla la separación. |
| Alcance | El acuse habilita Deshacer. El foco aterriza en Deshacer mientras dure el aviso y Volver regresa a la acción visible. |
| Símbolo | Botones y enlaces conservan sus rótulos del HTML. Los folios se consultan al expandir el detalle. |
| Familia | Conserva Controles y hojas v1.17. La app usa datos reales y preserva los vínculos originales. |

Revisión independiente del HTML con datos ficticios en Edge y WebKit 360 × 800, texto al 100 % y 200 %. El aviso original caduca a siete segundos y pierde foco. Se conserva su posición, se enfoca y queda disponible al usarlo. Volver desde separar retorna a un control visible. La UX conectada se revisará con la misma referencia antes de publicar.

[Comparación WebKit al 200 %](../ux/propuestas/reunir-separar-fichas-629/webkit-200-629-comparar-fichas.png) · [Confirmación Edge al 100 %](../ux/propuestas/reunir-separar-fichas-629/edge-100-629-confirmar-separacion.png) · [Resultado Edge al 200 %](../ux/propuestas/reunir-separar-fichas-629/edge-200-629-fichas-separadas.png).

DoR aprobado 13/13 después de publicar y cerrar #566. El iPhone físico quedó diferido.
