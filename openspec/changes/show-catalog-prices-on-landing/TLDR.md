# TL;DR: el precio de la ficha llega solo a la landing

Issue #274. Cada ramo del catálogo tiene un interruptor «En mi página», apagado de fábrica, junto a su precio de venta
base; la primera vez se confirma a qué ramo de la página corresponde. Encendido, la tarjeta de ese ramo en la landing
dice «Desde $850» y «El envío va aparte». Un cron del Worker, aparte de la sincronización, recalcula cada 5 minutos con
la misma función que la app: la cifra nueva se ve a más tardar unos 7 minutos después de que el cambio llega al
servidor. En Ajustes pueden elegir «Fijos hasta que actualice», que congela lo que la página muestra, y
pulsar «Actualizar precios» (unos 2 minutos). Va en dos entregas: el precio fijo por ramo y «Ocultar» en temporada van
en la segunda. La lista pública solo lleva el ramo y su cifra redondeada: nunca costo, factor, receta ni ids.

Propuesta sin código hasta que #222 esté en main. Antes de programar: sí de MACA, capturas y crítica externa (Orquestador).
