# Línea base de Filtros de listas

El corte parte de `origin/main` (`3a30373`), con 107 pruebas en Shared y 477 pruebas de Vitest + 9 de Node en App.

- `QuoteLists.tsx` (`QuoteHistoryScreen`) filtra con `PaperSegments` (`todas`, `enviada`, `aceptada`), esconde los otros cuatro estados bajo `OrderDisclosure` («Otros estados»), muestra tarjetas `Card` con `AmountPanel` (`color.softGold`) y `Tag`, y limita la búsqueda al filtro activo.
- `OrdersScreen.tsx` filtra con `PaperSegments` (`hoy`, `manana`, `cancelados`), sin vista de «Próximos días», incluye `Eyebrow` («Pedidos», conteo del día, folio y turno), `GoldDrawing` en cabecera y `AmountPanel` en tarjetas `Card`, y limita la búsqueda al filtro elegido.
- [Evidencia E-025](../../../../docs/residencia/evidence/E-025-list-title-filters.md).
