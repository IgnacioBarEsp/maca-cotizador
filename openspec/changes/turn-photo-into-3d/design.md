## Context
El ramo abierto y la vitrina «Gíralo en 3D» relevan una foto por un `<model-viewer>`. Se conservan las decisiones de Ignacio: jalar para entrar, sin avisos a la vista, luz dorada y giro automático de 18°/s.

## Goals / Non-Goals
Que la foto y el primer cuadro del 3D sean la misma imagen, y que el volumen nazca de ella. No se cambia la forma de ningún ramo.

## Decisions
1. **La foto toma volumen (galería L-15).** Se compararon tres movimientos en la página real: A, el barrido con recorte; B, una luz que sube y levanta las flores; C, una luz que se abre desde el centro. Se eligió C con un escaneo corto antes: las flores brotan una por una, y el escaneo cuenta de dónde sale el modelo.
2. **Aplastar por el rayo de la cámara.** Cada punto se mueve sobre la línea que lo une con la cámara de la foto. Desde esa cámara nada cambia de lugar, así que el ramo plano y el ramo con volumen dibujan la misma imagen, y el relevo no se nota.
3. **Dos pinturas, una malla.** `frente` es la foto y `giro` la pintura completa. De 3° a 14° de la cámara de la foto entra el giro; de 3° a 22° la malla vuelve a su forma (`_DESPL`). Mientras el ramo florece, la foto aguanta hasta 16°, para que las flores salgan con su propia pintura; el ladeo de la tarjeta es de 13°.
4. **Todo ocurre en el sombreador.** La página solo mueve cuatro números por cuadro, sin volver a calcular la malla.
5. **Respaldo.** `preparar` devuelve `null` si falta la escena, el atributo o alguna de las dos pinturas, y entonces corre el barrido anterior. Con menos movimiento, el cambio sigue siendo directo. Si `foto-a-3d.js` tarda más de 3 s, no se le espera.
6. **Pausar solo detiene el giro.** La cámara que ya va en camino llega siempre a su lugar, aunque la pestaña se oculte, la vitrina salga de la vista o se abra otro ramo encima.
7. **Los guiones de pintura no se versionan.** Dependen de las fotos y rutas de la PC de Ignacio; quedan en su carpeta privada. `landing/README.md` describe el formato que necesita un ramo nuevo.

## Risks / Trade-offs
- Los modelos del celular pesan más (12.9 → 23.1 MB los 22; cada uno se descarga solo al abrirlo).
- De lado, la forma de cada flor sigue siendo la del modelo anterior.
- No se probó en un celular real ni en Safari o Firefox.
