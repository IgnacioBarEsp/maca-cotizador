# E-649 — Catálogo, insumos y compras v1.18

Revisión independiente [#649](https://github.com/IgnacioBarEsp/maca-cotizador/issues/649#issuecomment-7933664112). Variante P-134, datos ficticios.

- Insumos y Compras montados a 360 y 390 en ambos temas.
- 24 comprobaciones al 200 % sin corte, desborde ni error de JS.
- Ramos y ficha montados a 360, 390 y 1280.
- Panel cierra con Listo y regresa foco a Añadir flores e insumos.
- Ocultar y Deshacer visibles, talla guardada sigue oculta tras recargar.

Se verificaron día y noche efectivos. El panel devuelve foco tras cerrar y el tamaño editado se persistió en IndexedDB. Las pruebas montadas cubren conteo, compras y confirmación al descartar. El selector de insumos de Edge pasó.

El Worker c8eb86f9 lee del mismo D1 el ramo de la versión candidata y retiene sus metadatos. Las pruebas de escritura v1.17 con el Worker candidato comprueban recuperación de la marca, omisión y desocultar explícito. Validación integrada 48/48 app y 14/14 Workerd.

Los dos guiones legados de pestañas y ficha reproducen los mismos fallos de selector en 7d32b0bf y en el candidato. El ensayo del shell vigente aporta evidencia del port.

La primera CI detectó el portal directo en Catálogo. El panel usa ahora la ventana común y compone el PIN local con el bloqueo de Root. Con PIN y panel abierto, el panel desaparece y su borrador vuelve al desbloquear. La prueba independiente de guardado y recarga conserva la talla oculta, el foco vuelve y «Listo» sigue accesible. [Verificación posterior a CI](https://github.com/IgnacioBarEsp/maca-cotizador/issues/649#issuecomment-7934047410).
