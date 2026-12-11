# App web más ligera al arrancar

La app web baja sus fuentes de 17 TTF (1.6 MB) a seis WOFF2 de alfabeto latino (116 KB), las guarda para abrir sin conexión y las sirve sin la redirección 307 que veía QA. El paquete web pesa 15 % menos y el sondeo de 12 s ya no relee ni redibuja cuando no hay novedades, pero sí replanea los recordatorios al cambiar el día. Android e iPhone siguen con sus TTF. Issue [#233](https://github.com/IgnacioBarEsp/maca-cotizador/issues/233); evidencia [E-065](../../../docs/residencia/evidence/E-065-web-fonts-qa.md).
