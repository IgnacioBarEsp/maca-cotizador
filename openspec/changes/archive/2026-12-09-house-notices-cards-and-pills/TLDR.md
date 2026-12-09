# Avisos, secciones y estados de la casa

Implementa #204 (`house-notices-cards-and-pills`). Ignacio eligió «2 A · 3 A · 4 B» el 8 de diciembre de 2026.
- La ficha del insumo y la conversión a pedido confirman con la ventana de la casa de #201.
- Cada aviso info, ok o error pasa a una línea sin fondo.
- Las 5 tarjetas que quedaban van sobre el crema, y la receta del pedido en renglones.
- El estado entra al renglón como en Catálogo B, y el selector «Desde un ramo» usa la tarjeta de foto de Catálogo B.
- El pie del pedido son filas de la casa, con «Cancelar pedido» en rojo (C de la ronda del pie, 9 de diciembre de 2026).

Con esto ninguna pantalla usa `Card` ni `Tag`, y el contrato de diseño falla si vuelven. La evidencia está en [E-037](../../../../docs/residencia/evidence/E-037-house-notices-cards-and-pills.md).
