# Línea base

- El README todavía describía la preparación del entorno, aunque la base, catálogo y cotizador ya tienen evidencia E-012 a E-016.
- Product CI corre tipos y pruebas de Shared, Server y App, además de la exportación local. El constructor tiene sus propios workflows.
- QA y los APK de vista previa se armaban de forma manual. El APK de Android es un producto generado por Expo, que usa SQLCipher. El árbol nativo generado está fuera de Git.
- QA utiliza Wrangler, D1 y KV. Antes de este cambio, una URL de salud podía presentar el HTML de la SPA. Las sondas deben distinguir la página del Worker.
- Dependencias operativas: un QA ya desplegado con una única versión activa, los secretos de su entorno y una etiqueta que coincide con la versión en app.json. El trabajo local no prueba la capacidad de la cuenta para desplegar o publicar.
