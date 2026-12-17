# Base de trabajo

#459 comprobó el encuadre con los medios exactos del ensayo privado. #463 admite las dos imágenes opcionales pero todavía no las conecta al compilar. #137 trata del tutorial y no cubre este ajuste. El único diseño aprobado es P-85 junto con las correcciones de textos P-87.

La [imagen](../../../../product/app/src/ui/WelcomeArt117.tsx) respeta el encuadre, temas y reflujo de [P-85](../../../../docs/residencia/evidence/E-459-bienvenida.md). La [entrada](../../../../product/app/src/shell/ConnectedEntry117.tsx) ofrece dos fuentes opcionales. La [prueba de composición](../../../../product/app/scripts/test-connected-layout-117.mjs) cubre las cuatro vistas de entrada sin recursos privados. [Metro](../../../../product/app/metro.config.js) ya separa las variables públicas de cada instalación.

No incluir el HTML, medios, rutas locales ni capturas en Git. El titular y el operador local conservan el control de las copias.
