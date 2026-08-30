# TL;DR — validación física del spike Expo

## Intención

Convertir la compatibilidad pendiente de Android, iPhone y web móvil en evidencia observada, sin presentar el spike ficticio como una aplicación de MACA.

## Enfoque

Usar Expo Go SDK 54 y navegadores móviles reales para repetir el recorrido local-first ya comprobado en web de escritorio, registrando cada resultado por superficie.

## Resultado esperado

E-006 distinguirá `PASS`, `FAIL`, `BLOCKED` y `SKIP`; sólo los `PASS` físicos verifican la superficie y todos conservan los límites de la prueba.

## Límite

No se elige arquitectura ni proveedor, no hay sincronización real entre dispositivos y no se usan datos o cuentas de MACA.
