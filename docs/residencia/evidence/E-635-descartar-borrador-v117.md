# E-635 · Descartar y recuperar un borrador

[Encargo #635](https://github.com/IgnacioBarEsp/maca-cotizador/issues/635) · 20 de diciembre de 2026

En `1ffbbea3`, el Worker y Mostrador pasaron 30 pruebas. Dominio y retención pasaron 14. El Worker compara la revisión y el autor del borrador antes de marcarlo. La recuperación conserva campos y revisiones canónicas. En la prueba de concurrencia, si el descarte gana, Mostrador revierte pedido y pago. Apartar conserva su revisión original. Retención elimina el borrador y su marca juntos.

En el candidato con #635 integrado, los recorridos del Worker de borradores, Mostrador y Club pasaron 95 pruebas. La revisión independiente cerró concurrencia y retención. Se sigue verificando el aviso y la recuperación cuando la confirmación llega tras actualizar el catálogo de la misma sesión.

En `881ba866`, una actualización del catálogo en la misma sesión preserva el seguimiento. El observador local reconoce el acuse exacto incluso al remontar la pantalla con una intención pendiente y sin `opId`. La observación no sincroniza, no vuelve a encolar y deduplica lecturas simultáneas. Tipos, lint y 449 casos de app pasaron. La revisión independiente cerró con cero Blockers y cero Majors.

## Edge y WebKit

El export `index-35e83a68a1950edb31773205e7688c4b.js` pasó en Edge de escritorio y WebKit a 360 × 800. Con el acuse retenido, la hoja mostró «Descartando…» sin ofrecer Deshacer. Después del acuse salió solo la cotización elegida y Deshacer recibió el foco. La recuperación devolvió una sola ficha con el mismo ID, folio reservado, receta y foto. El borrador de control quedó intacto. Edge recibió una actualización del catálogo en la misma sesión. La florista puede seguir con teclado o tocar el control de 48 px en WebKit.
