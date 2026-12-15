# Brownfield baseline

- `product/app/src/ui/QuoteShareScreen.tsx` en la rama del PR A (`865ea712`, P-50): la tarjeta con el kit viejo (P-37, P-06): `BackBar` con «⋮» solo mientras espera respuesta, `Title`, tarjeta con borde, total en caja dorada con «Válida hasta», envío en contorno y acciones secundarias en filas (`Tap`) con paneles en línea para la lista de flores, el nombre del ramo nuevo y las preguntas de «Ya la mandé» y «Cancelar cotización».
- La lógica de P-06: compartir deja «Por responder» porque el teléfono no sabe si el mensaje salió; «No la mandé» lo corrige y su contrario pregunta antes; las respuestas esperan con «Deshacer» hasta salir; la imagen se prepara del dibujo.
- `product/app/src/ui/system/` (lote 2, #401, y props de P-50): `ActionFooter` con `detail`, `SystemSheet`, `ConfirmSheet`, `ListRow`, `IconButton`, `Notice`, `ToastProvider` y `SystemField` de un renglón.
- `scripts/fixtures/quote-editor.tsx`: el ramo de muestra siempre con foto.
