# TL;DR: Clientes muestra personas, su historia y su reconocimiento

## Intención

Que Clientes responda «quién es esta persona, cómo va nuestra relación y qué ha pedido» sin competir con Pedidos ni con Cotizar. Ignacio aprobó sin cambios la ficha de 134-A el 30 de noviembre de 2026: 12 elementos, una sola nota dorada y ninguna línea de ayuda.

## Enfoque

- **La lista solo muestra personas:** el nombre en serif y un solo dato de la relación, con el moño en las clientas de casa (alternativa A). Desaparecen precios, saldos, folios y estados.
- **La ficha conserva exactamente el orden aprobado:** nombre subrayado, moño y nivel, canal y «desde», Escribir y Llamar, listón de conversión, nota subrayada, historial sin importes y «+» para cotizarle.
- **Cifras verificables:** «pedidos» cuenta entregados reales, no cancelados ni prácticas; «N de M» cruza cotizaciones con `sentAt` y pedidos por `order.quoteId`. Las cifras parciales se declaran cuando algo no se puede leer.
- **Niveles (decisión de Ignacio, 30 de noviembre):** Nueva con 0 o 1 pedido entregado, Frecuente con 2 a 5 y Clienta de casa con 6 o más.
- **«Desde» sin modelo nuevo:** `createdAt` ya se guarda; solo se proyecta en `ClientRecord` y `readClient`.
- **Acciones directas:** tocar nombre o nota abre su edición ya enfocada; Escribir abre WhatsApp, Llamar abre el marcador y nada se envía solo. El «+» reutiliza el flujo de ramo y preasigna a la persona.
- **Diseño vigilado:** `designContract.test.ts` cubre la pieza visual nueva. E-021 reúne pruebas, capturas en Edge a 360 px y en el Galaxy S21, autoauditoría y prueba del recién llegado.

## Límite

134-A solo cambia la app y sus specs. No cambia `product/shared`, el Worker, D1 ni la sincronización. Quedan fuera cumpleaños y «¿Cómo te conoció?» (134-B), archivar y unir (134-C), mensajes automáticos y cualquier dato real de clientas en pruebas o capturas.
