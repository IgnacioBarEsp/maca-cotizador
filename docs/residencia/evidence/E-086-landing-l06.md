# E-086 · Landing L-06

Playwright con Edge emulado a 360 × 800 y a 1440 px de ancho. Vista previa final de Pages y verificación posterior en producción.

- El modal abre la foto y el GLB de Berenice en móvil.
- En escritorio los métodos se ven uno por vez; en móvil aparecen por renglón, igual que los dos turnos.
- Redes amplía de seis a nueve publicaciones y conserva el foco al usar teclado.
- En la pulsación sostenida sobre la luna, el salto y la señal táctil empiezan juntos en la emulación móvil.

Los 22 pares de imágenes y 22 pares de modelos respondieron en Pages. Cada variante móvil pesa menos. Se comprobó la respuesta 206 del audio y la versión anterior conservada.

[Revisión de la landing](../../../openspec/changes/archive/2026-12-17-finalize-landing-showcase/review.md) · [Despliegue](https://09b14128.maca-floreria.pages.dev/)

## Ajustes después de la prueba de Ignacio

- El aviso de música apunta al engrane. La música empieza con un gesto explícito en el aviso o en el engrane. Cerrar el aviso mantiene la visita en silencio.
- En Reseñas, la cinta ocupa todo el ancho y la pausa queda debajo, con objetivo de 48 × 48 px. El mazo usa scroll y snap nativos en pantallas táctiles. Sus flechas miden los destinos en cada paso.
- La pulsación lunar pide 560 ms. El salto dura 235 ms y la señal háptica arranca con él.
- En Día y Noche, al bajar más allá del arco se reproducen los costados una vez por entrada. Volver a subir y bajar en la misma pestaña conserva esa cuenta.

La captura de Ignacio mostraba el hueco a la derecha de la cinta. Las mediciones posteriores cubrieron los anchos 390 y 1440. WebKit con perfil de iPhone 13 comprobó las flechas del mazo. Edge con la misma pantalla comprobó el gesto táctil y las flechas. El iPhone físico queda pendiente.

La vista previa [8b1fa2cc](https://8b1fa2cc.maca-floreria.pages.dev/) y el paquete final [2b44729b](https://2b44729b.maca-floreria.pages.dev/) usan los mismos archivos. El retorno inmediato es [09b14128](https://09b14128.maca-floreria.pages.dev/).
