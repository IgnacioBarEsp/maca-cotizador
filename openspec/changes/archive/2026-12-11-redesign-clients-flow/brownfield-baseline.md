# Línea base

En `main` (`0b16203`), el «+» de Clientes abre una ficha en blanco (`product/app/src/ui/ClientsScreen.tsx` y `ClientRelationships.tsx`). Confirmar el nombre ya escribe la clienta, antes de conocer su teléfono. Si ese teléfono es de otra persona, el aviso «Ese teléfono ya está en la ficha de…» llega después y la ficha recién creada se queda a medias y repetida. El buscador de Clientes no ofrece agregar lo que se buscó; el selector «¿Para quién es?» de Cotizar sí.

El registro de flujos mide F-10 en 4 · 15 toques. Al escribir, el campo del nombre mide 41 px de alto, el del teléfono 23 y el de la nota 26; la fila sí mide 48. La nota sale en serif, contra la nota local de [08](../../../../docs/residencia/ux/08-protocolo-de-diseno.md). La lista y la ficha no crecían con el tamaño de letra del navegador.

No cambian la ficha aprobada en 134-A, las cifras de relación, el alta desde «¿Para quién es?», `saveClient`, el Worker ni el esquema.
