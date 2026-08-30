# Registro de actualizaciones

Esta vista resume hitos actuales. La cronología completa y las pruebas viven en [Historia verificable](../04-history.md) y [evidence](../evidence/README.md).

## 30 de agosto de 2026

- Se completó la validación física #85. Ignacio reportó correcto el recorrido base del spike en Expo Go Android, Expo Go iPhone, Chrome Android y Safari iPhone, sobre Galaxy S21 con Android 15 e iPhone 16 Pro con iOS 26.6.1.
- Al repetir ediciones antiguas o crear cotizaciones se observaron conflictos visibles, no un fallo: la captura Android muestra cero pendientes, siete conflictos y la cotización vigente conservada; no hubo congelamiento y la limpieza funcionó. Expo Go y Chrome eran la última versión descargada de tienda, pero no se anotó su build exacto; se registra como deuda menor de reproducibilidad.

## 28 de agosto de 2026

- Se cerró el discovery técnico #39 y se conservó Expo/React Native como candidato, no como arquitectura aprobada.
- Se implementó y cerró el spike #33. Web de escritorio pasó persistencia SQLite, trabajo offline, reconexión simulada, reintento idempotente y conflictos visibles con datos ficticios.
- La ejecución física inicial se registró después en #85; aún no existe proveedor, autenticación o backend de producción, ni una selección de arquitectura final.
- Se acordó que la reunión general y una nueva grabación no bloquean arquitectura, normalización ni catálogo; la validación focalizada sí bloquea el motor definitivo de precios.
- El issue #83 incorporó estas seis guías y el control documental obligatorio previo al archivo SDD; su change pasó 18/18 gates y quedó archivado para integrarse por PR.

## 27 de agosto de 2026

- Se confirmó experiencia universal Android/iPhone/web, cuentas separadas equivalentes y funcionamiento esencial sin conexión.
- Se definió la política propuesta de conflictos: último cambio aceptado para datos editables; revisiones protegidas para cotizaciones/pedidos; anotaciones independientes para pagos; borrados durables.
- Todo el sistema interno del deck quedó como promesa real. Sólo la página pública conserva la intención condicionada.
- El cambio #79 consolidó fuente de verdad, backlog de 500 horas y sistema de evidencia; el ruido anterior se conservó sólo como historia trazable.

## 24 de agosto de 2026

- El deck fue entregado por WhatsApp y recibió una respuesta muy positiva.
- MACA compartió cotizador, listado, 22 fichas, fotografías, comentarios y audio.
- Se confirmaron fracciones decimales y categorías generales; se detectaron contradicciones de fórmulas que no deben resolverse por suposición.

## Política

Una reacción positiva, prototipo o spike prueba comprensión o viabilidad, no funcionalidad de producto terminada. Una función se registra como entregada sólo con especificación, implementación y evidencia verificable.

## Fuentes canónicas

- [Historia verificable](../04-history.md)
- [Decisiones](../03-decisions.md)
- [Evidencia](../evidence/README.md)
- [GitHub Project](https://github.com/users/IgnacioBarEsp/projects/2)
