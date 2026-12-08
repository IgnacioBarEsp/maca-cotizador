## Context

La landing usa el motor Web Audio del taller. El detalle y la polaroid comparten la misma clave. La guía tiene una tabla de señales para el recorrido animado y otra para movimiento reducido.

## Goals / Non-Goals

- Variar la interpretación conservando los materiales y la mezcla de cada familia. Asignar materiales propios después de la caja. Añadir música y su ajuste al control de audio actual sin rediseñar la página.

## Decisions

1. Conservar las grabaciones y motivos elegidos en #131. Para las nuevas tomas usar recortes alternativos de papel A4 ya licenciado, edición pequeña de la firma y el motivo existente para la cortina. El foley posterior a la caja se extrae de otras grabaciones de Sonniss disponibles en el equipo. El procesamiento local con FFmpeg permite repetir y medir los resultados sin modelos, cuentas ni compras.
2. Los nuevos sonidos de la guía corresponden a tarjeta, tela, mapa, pago y folio. Las tablas animada y reducida comparten esas claves. Reutilizar el motor actual con sus ganancias, enfriamiento y selector de variantes. Mantener sin cambios los clips, la mezcla y el disparo de la caja y brisa.
3. Las variantes igualan la duración de su referencia dentro de 25 ms y su RMS dentro de 1 dB. Revisar picos y bandas amplias para evitar saltos de mezcla. Kalimba y cajita se comparan por separado, pues tienen colas de distinta duración. Las señales nuevas heredan los objetivos de nivel y duración del momento que sustituyen.
4. El grupo de audio ocupa el espacio de Sonido. Altavoz, nota y engrane tienen áreas táctiles de 48 px, iconos de 19 px y colores existentes. Ignacio eligió una nota con la diagonal invertida solo al apagarla y un panel de volumen a la derecha que preserve la portada. A tamaños estrechos, el panel se ancla debajo del engrane y se alinea al borde derecho. Toma la serif, los tonos de papel y los números subrayados de la casa.
5. Una pista local en bucle y un canal Web Audio separado evitan mezclar los volúmenes. Media y contexto se habilitan al pulsar Música. La portada conserva los efectos activos por omisión, pero espera una interacción antes de descargar y emitir sonido. El fundido y la caída ligera se disparan al iniciar la pista. Los pétalos se omiten con movimiento reducido.
6. La corrección separa el CSS del audio del CSS general y monta el panel fijo en el cuerpo. Así abre fuera del flujo aunque se sirva un CSS general antiguo. Un destello espera el final de la entrada y se repite al recargar. Los pétalos son el mismo gesto de la landing, disparado en la primera reproducción confirmada y retirado al terminar. Con movimiento reducido el destello queda como un realce quieto.

7. «Luz de tarde» vive en `luz-de-tarde.css` y `luz-de-tarde.js`, cargados después de la hoja y el script de la landing. Un puente `window.__macaAudioBridge` expone el grafo de audio de `app.js`, y `luz-de-tarde.js` toma el control de la música desde ese puente. `initMusicControl()` queda definida sin llamarse, como respaldo documentado; no se borra. Los pétalos reciben un factor de movimiento de 1,55 solo con `data-afternoon-motion="on"`. La primera música lleva a Atardecer, o a Noche entre 19:30 y 05:59 hora local; la elección manual manda. Noche usa luz de luna blanca desde la esquina superior derecha y la paleta nocturna en Catálogo, Reseñas y Nosotras. Con movimiento reducido no hay capas de transición, rayos ni caída.

## Risks / Trade-offs

- Un número pequeño de clips nuevos aumenta la primera descarga tras habilitar audio. Usar recursos mono comprimidos a 48 kHz. El bloqueo de audio de la plataforma conserva el modo silencioso existente.
- Dos archivos nuevos suman 101 KB sin comprimir (23 KB con gzip). El script es diferido y no bloquea la portada.
- Cómo pedir en Noche conserva el marfil de Día desde la dirección hacia abajo. Queda como pregunta abierta para Ignacio, fuera de este cambio.
- Las métricas no sustituyen la escucha. La aprobación de oído se recoge en la landing local. Se conservan los originales para revertir sin pérdida.
