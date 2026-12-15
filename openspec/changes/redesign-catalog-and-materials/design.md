## Context

Prototipos `p6-catalogo.html` y `p6-insumos.html` de Neon, aceptados por Fable en `VEREDICTO-LOTES-5-6.md` §R3, con las reglas de `ESPECIFICACION.md` §2. F-11 de `10-flujos.md` conserva su meta; el insumo pasa de pantalla a hoja.

## Decisions

1. **Día fijo hasta el lote 7**, con `EDITOR_SCHEME` de `quoteScheme.ts`, como el editor, la tarjeta y Apartar.
2. **Solo el sistema.** Lo que faltaba se pidió como prop o pieza del sistema: `ListRow` con `valueMeta` («c/tallo» bajo el precio) y `status` (palabra en tinta, sin caja); `SystemSwitch` con `divider` para ir entre filas sueltas; `Fab` con `accessibilityLabel`; `PhotoCard` (foto 4:5 o «Sin foto» del mismo tamaño) y `Tabs` nuevos. `designContract.test.ts` falla si el catálogo escribe un valor a mano.
3. **Precio de la tarjeta:** un ramo de varios tamaños dice «Desde» con el menor; uno de un tamaño, su precio, sin nombrar el tamaño (§2.8).
4. **Archivar y restaurar:** archivar avisa con «Deshacer» de 5 s; «Archivados (N)» al final de la rejilla abre una hoja con «Restaurar» (E7).
5. **La hoja del insumo no pierde campos.** Lo que el prototipo no dibuja (tipo, «Se cobra con ganancia», «También le dicen», nota, foto y «Borrar») queda bajo «Más detalles» al final de la misma hoja; el aviso «Cambiar el precio ajusta N ramos del catálogo.» sale de `materialPriceImpact`.
6. **Insumos en filas sueltas sobre el papel** (Fable, por delegación de Ignacio, veredicto del #414): filas iguales de 56 con el divisor fino, sin relleno ni tarjeta, como 4B de P-53; el bloque final («Mostrar lo que no está disponible» y «Cargar desde Excel») igual, separado por 24 de aire. Las listas dejan bajo la última fila el alto del botón flotante.
7. **Salir de la hoja con cambios** pide «Descartar cambios» o «Cancelar»; al cerrarse, el foco vuelve a quien la abrió.

## Deviations from the prototype

- **Sin el estado `rechazado`.** La app no rechaza un ramo por nombre repetido: lo guarda y avisa «Ojo: ya había otro con ese nombre». No se inventa un rechazo que el dominio no tiene (VERIFICAR EN CÓDIGO 9 de la especificación).
- **Buscador siempre visible** en lugar de detrás de una lupa, como estaba en la app; sin los puntos del paginador.
- «Cargar desde Excel» y «Mostrar lo que no está disponible» viven solo en Insumos, como el prototipo.
- La hoja del insumo dice si tiene foto, sin vista previa.
- «Desde un ramo», en Cotizar, usa la misma tarjeta.
- **El indicador de guardado no va en la cabecera de Catálogo.** Hoy ninguna raíz lo lleva (vive en Ajustes); ponerlo en las cinco raíces a la vez es trabajo del shell, fuera de este PR.
- **Vacío sin cuenta:** el catálogo vacío sin cuenta conserva P-31 («Entrar con mi cuenta» y «Empezar uno aquí»).
