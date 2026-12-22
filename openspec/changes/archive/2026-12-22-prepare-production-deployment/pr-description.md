# Preparar el despliegue de producción de MACA (#65)

Before: solo había QA. El APK de pruebas se llamaba como producción (`com.residencia.maca`), el allowlist se editaba a mano y nadie avisaba si fallaba el respaldo.

After: despliegue y APK de producción manuales, separados de QA y con comprobaciones automáticas antes de publicar; vigilancia del respaldo; alta y baja de cuentas con un script; la app de pruebas es «MACA pruebas» (`com.residencia.maca.qa`) y la app sube a 0.6.0.

## Importante al fusionar
- **El primer APK de pruebas no es una actualización.** `release-apk.yml` cambia de paquete a `com.residencia.maca.qa`, así que se instala como una app aparte, empieza vacía y pide entrar con la cuenta de QA. Nadie debe esperar que la app de pruebas instalada se actualice sola.
- **Sincronizar la app vieja antes de quitarla.** Lo que no haya subido se pierde al desinstalarla.
- Antes de instalar producción hay que desinstalar la app vieja (mismo paquete, otra firma).
- Después de fusionar, crear la etiqueta `v0.6.0` en ese commit de `main`.
- **Repositorio público (D-060).** Hasta esta rama, `release-apk.yml` exigía un repositorio privado y, desde el 13 de diciembre, se negaba a compilar; `apk-produccion.yml` hacía lo mismo. Ahora los dos compilan y publican la Release como **borrador**, que solo ven quienes escriben en el repositorio. Ignacio baja el APK con su sesión; publicar el borrador lo haría descargable para cualquiera.
- Antes de encender `PRODUCCION_ACTIVA`, correr «Vigilar respaldo de producción» con `probar_aviso` para comprobar que llegan los avisos.

## How
Flujos `deploy-produccion.yml`, `apk-produccion.yml` y `vigilar-respaldo-produccion.yml`; `product/server/scripts/produccion.mjs` con sus pruebas. Detalle en el change `prepare-production-deployment` y en [E-069](../../../../docs/residencia/evidence/E-069-produccion-segunda-revision.md). Pasos de operación en la guía 07; la ruta corta para el piloto del 16 de diciembre está en su sección 10.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
