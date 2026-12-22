# TLDR

Portar Cotizar y Mis cotizaciones a la Web v1.18 de P-134 en F1 Desde cero, F2 Desde un ramo, F3 Por monto y F5 historial: Inicio Cotizar, catálogo y Por monto, editor en tablitas, tarjeta compartible y los seis filtros exactos. Reutiliza montaje, librerías y contratos reales; conserva datos y estados previos; persiste archivo y Papelera en la entidad lateral compatible `quoteMarks118` (sin campos nuevos en `quote` ni editar `status`) y usa la única Papelera de Más de F10 (#648), sin purga.

## Why

La Web del taller ya tiene el canon v1.18 elegido por Ignacio (P-134) y la base de tokens y señales de #643, pero Cotizar sigue en v1.17 y no cubre F1, F2, F3 y F5 del port. La florista necesita cotizar con menos ruido, ver la tarjeta en vivo, conservar la opción elegida al abrir, compartir o entrar a Apartar, y encontrar sus cotizaciones con los filtros exactos del canon sin perder borradores ni estados anteriores; y los clientes v1.17 no pueden perder filas por campos nuevos en `quote`.
