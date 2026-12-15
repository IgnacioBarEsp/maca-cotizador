## Context

Prototipos `p6-catalogo.html` y `p6-insumos.html` de Neon, aceptados por Fable en `VEREDICTO-LOTES-5-6.md` §R3, con las reglas de `ESPECIFICACION.md` §2. F-11 de `10-flujos.md` conserva su meta; el insumo pasa de pantalla a hoja.

## Decisions

1. **Día fijo hasta el lote 7**, con `EDITOR_SCHEME` de `quoteScheme.ts`, como el editor, la tarjeta y Apartar.
2. **Solo el sistema.** Lo que faltaba se pidió como prop o pieza del sistema: `ListRow` con `valueMeta` («c/tallo» bajo el precio) y `status` (palabra en tinta, sin caja); `Surface` con `part` para partir una tarjeta entre filas; `Fab` con `accessibilityLabel`; `PhotoCard` (foto 4:5 o «Sin foto» del mismo tamaño) y `Tabs` nuevos. `designContract.test.ts` falla si el catálogo escribe un valor a mano.
3. **Precio de la tarjeta:** un ramo de varios tamaños dice «Desde» con el menor; uno de un tamaño, su precio, sin nombrar el tamaño (§2.8).
4. **Archivar y restaurar:** archivar avisa con «Deshacer» de 5 s; «Archivados (N)» al final de la rejilla abre una hoja con «Restaurar» (E7).
5. **La hoja del insumo no pierde campos.** Lo que el prototipo no dibuja (tipo, «Se cobra con ganancia», «También le dicen», nota, foto y «Borrar») queda bajo «Más detalles» al final de la misma hoja; el aviso «Cambiar el precio ajusta N ramos del catálogo.» sale de `materialPriceImpact`.
6. **Salir de la hoja con cambios** pide «Descartar cambios» o «Cancelar»; al cerrarse, el foco vuelve a quien la abrió.

## Deviations from the prototype

- **Sin el estado `rechazado`.** La app no rechaza un ramo por nombre repetido: lo guarda y avisa «Ojo: ya había otro con ese nombre». No se inventa un rechazo que el dominio no tiene (VERIFICAR EN CÓDIGO 9 de la especificación).
- **Buscador siempre visible** en lugar de detrás de una lupa, como estaba en la app; sin los puntos del paginador.
- «Cargar desde Excel» y «Mostrar lo que no está disponible» viven solo en Insumos, como el prototipo.
- La hoja del insumo dice si tiene foto, sin vista previa.
- «Desde un ramo», en Cotizar, usa la misma tarjeta.
