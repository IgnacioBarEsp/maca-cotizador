# Base de trabajo

La aplicación mantiene Hoy, Pedidos, Catálogo y Clientas en Navigator. #457 implementó la acción Android para dos posiciones y #467 completó la cabecera de entrada privada. F-15 recoge el acceso a Ayuda y a la descarga desde Más. #416 es el rediseño previo y #137 corresponde al tutorial. Ignacio eligió únicamente el HTML v1.17.

El [navegador](../../../../product/app/src/nav/Navigator.tsx) no ofrece Más. El componente [AndroidDownload](../../../../product/app/src/ui/AndroidDownload.tsx) ya distingue entre Bienvenida y Más. [Bienvenida](../../../../docs/residencia/evidence/E-467-medios-bienvenida.md) usa la misma flor ornamental. La [copia de ensayo](../../../../product/app/scripts/web-route-fixture.mjs) permite probar rutas sin mostrar una identidad privada. No incluir el HTML ni sus medios en el repositorio.
