# Línea base

- `5fb02cd` contiene #163 y la fila de alta de clienta de 134-A.
- `DraftEditor` redirige a pantallas de materiales y clientas. Tiene chips para tamaño y motivo y presenta el precio en un panel dorado.
- `QuoteShareScreen` prepara la tarjeta y gestiona compartir. El guardado de un ramo nuevo vive en el editor y usa `saveQuoteAsModel`.
- `quote/repository.ts` conserva referencias, snapshots, autosave y cancelación. El dominio compartido calcula en centavos.
- Superficie prevista en `product/app` y en estas especificaciones y evidencias. [Resultados de partida](../../../../docs/residencia/evidence/E-022-quote-editor-in-place.md#línea-base).
