# E-094 · Pedido de plataforma

[#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94) · F-08 · P-128 · D-017 y D-049 Q3.

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Recorrido «Pedido de plataforma», «Captura manual» y «Agendar plataforma» del HTML v1.17. |
| Huecos y ubicación | Agenda abre el editor. El importe y la receta se resuelven antes de continuar. Los datos de entrega y el folio van en su segunda pantalla. |
| Alcance | Un registro por folio externo activo del taller. La fecha, receta y saldo abren el mismo pedido en Agenda y Compras. |
| Símbolo | «Continuar con la entrega» y «Agregar a la agenda» nombran la acción. El aviso de coincidencia permite ver el pedido existente. |
| Familia | Pantallas y controles de Cotizar y Apartar en modo plataforma. Las dos etapas son las del HTML elegido. |

**Fuente aprobada.** HTML v1.17, editor 4482, entrada en Agenda 4862, formulario 4711 y validación de folio 4769–4774. Edge y WebKit recorrieron un pedido ficticio de recogida y otro a domicilio sin red exterior. El primero quedó confirmado con su saldo completo. El segundo sumó envío al importe y pidió el motivo de la excepción.

**Decisión de identidad.** El folio externo es obligatorio. Se compara tras normalizar mayúsculas, acentos y espacios. La coincidencia de folio activo del taller tiene prioridad frente a una coincidencia por fecha, comprador e importe. Esta última ofrece confirmar otro pedido. El requisito anterior permitía folio vacío. #94 registra el cambio aprobado para la web v1.17 y conserva el alcance manual de D-017.

**Correcciones de integración.** Al abrir un aviso por folio, la única salida de avance es revisar el pedido existente. El servidor preserva la misma regla ante guardados simultáneos. El folio se anuncia como obligatorio y recibe foco si falta. Las advertencias de turno anuncian cambios. El borde del folio alcanza el mínimo de contraste y el pie conserva 20 px de margen en teléfono.

**Medidas de referencia.** A 360 × 800, Edge y WebKit refluyeron sin desborde con texto al 200 %. Campos de al menos 48 px. «Continuar» llega a 107 px al 200 %, «Agregar» a 65 px. Ocho acciones en recogida para una compradora sin ficha. Cinco más al elegir domicilio y los datos básicos, más fecha, cargo o motivo si corresponde. Evidencia de la aplicación conectada pendiente.
