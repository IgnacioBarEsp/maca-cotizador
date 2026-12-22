## Why
Ignacio pidió que la landing cargue y responda lo más rápido posible, en celular y en computadora ([#650](https://github.com/IgnacioBarEsp/maca-cotizador/issues/650)). La auditoría encontró que el costo no está en las fotos, sino en animaciones que corren en el hilo principal y en un paquete sin minificar que se vuelve a pedir en cada visita.

## What Changes
- Las ramas de Atardecer se dibujan en lienzo, con las mismas semillas, trazos y tiempos. GSAP y sus complementos salen de la página.
- Los pétalos, la cortina, el emblema y las marcas de luz se mueven en la GPU; el cielo en calma de Noche dibuja menos cuadros.
- El visor 3D espera a que pare el scroll. El dedo que desliza ya no descarga modelos y, en pantallas táctiles, el ramo vecino se descarga al elegirlo.
- Los modelos del celular conservan todos sus triángulos con un tercio menos de peso.
- `landing/empaquetar.mjs` minifica, pone huella en los nombres, junta las hojas de estilo y escribe en la página las reglas de la primera pintura.

## Capabilities
### Modified Capabilities
- `landing-sound-cues`: la pasada de producción incluye ramas en lienzo, 3D en calma y animaciones que no bloquean.
- `landing-loading-states`: la portada se pinta sin esperar hojas de estilo y una segunda visita reutiliza lo descargado.

## Impact
Superficies: ui, infra-deploy y documentation. Archivos de `landing/`; la app no cambia. Dependencias: ninguna de producción; esbuild 0.28.2 (MIT) para preparar el paquete y glTF-Transform 4.5.1 (MIT) para los modelos del celular. Riesgos: una diferencia visual, una regla crítica que falte o un nombre con huella mal escrito. Rollback: volver a desplegar la versión anterior en Pages y revertir el PR. No incluye cambios de diseño, textos o sonidos.
