# README actual, QA continuo y APK en Releases

Issue de origen [#125](https://github.com/IgnacioBarEsp/maca-cotizador/issues/125). Superficies: documentación e infraestructura de despliegue.

## Por qué

El README quedó atrás del producto. CI comprueba los paquetes, pero la actualización de QA y la distribución del APK dependen de una sesión en la PC del residente.

## Qué cambia

- README en español con estado, arranque, pruebas e índices.
- Actualización del Worker y la web de QA desde cambios de producto en main, con migraciones, sondas y rollback.
- APK de vista previa arm64 firmado y publicado en Releases privadas, con verificación de 16 KB, SHA-256, notas y evidencia.
- Guía de activación y estados SKIP cuando faltan secretos. La activación la hace el dueño de las cuentas.

## Fuera de alcance

Producción, tiendas, iOS, creación de secretos, ejecución remota y cambios de permisos. No se aprueba costo adicional ni se añaden dependencias de producto.
