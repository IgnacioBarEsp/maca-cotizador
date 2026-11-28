# E-016 — Cargar el catálogo completo

Estado al 28 de noviembre de 2026. Evidencia del cambio [#43](https://github.com/IgnacioBarEsp/maca-cotizador/issues/43) (`load-real-catalog`).

El catálogo completo de la florería (flores e insumos, ramos con su receta, tamaños y foto) llega a la cuenta en un solo archivo, que se carga desde la web con «¿Tienes el archivo de tu catálogo completo?». Los datos reales de MACA no se versionan (D-048): aquí solo constan conteos y resultados.

| Verificación | Resultado | Evidencia |
|---|---|---|
| Dominio compartido | PASS | 86 pruebas, incluidas 8 del plan del paquete: idempotencia por nombre, receta con flor desconocida, tamaños repetidos o de más, foto dañada, foto de más de 400 KB, tipo de foto por sus primeros bytes y archivo de más de 40 MB |
| App | PASS | 168 pruebas, incluidas la carga completa, la segunda carga sin duplicados y la foto guardada que no se puede decodificar |
| Revisión adversarial independiente | PASS tras corregir | Otro modelo revisó el cambio en solo lectura: 0 Blockers, 3 Majors y 1 Minor, corregidos con pruebas (tarea 4.2) |
| Barrido de privacidad del diff | PASS | 0 nombres de ramos o flores de MACA, 0 fotos, 0 nombres de personas; los montos de las pruebas son ficticios (tarea 4.1) |
| Paquete real, en privado | PASS | 25 flores e insumos, 22 ramos y 22 fotos; el plan da 0 problemas (tarea 3.1) |
| Carga en QA con un paquete ficticio | PASS | Ver la sección siguiente |
| Carga del paquete real en la cuenta de prueba y llegada al Galaxy S21 | Pendiente | Se hace después de las capturas del S21 del cotizador, para que ninguna evidencia muestre datos reales (tarea 3.2) |

## Carga en QA con un paquete ficticio, 28 de noviembre de 2026

QA desplegado desde `1695edf` (cotizador con la revisión 8.1 y este cambio). Paquete `maca-catalogo` v1 armado solo con datos ficticios: los 20 insumos y los 8 ramos del [catálogo de demostración](catalogo-demo-cotizador.md), ya cargados antes por las pantallas, más 2 ramos ficticios nuevos con foto y 1 ramo inválido a propósito, con un insumo que no existe. Se cargó desde la web con la cuenta ficticia B.

| Paso | Resultado |
|---|---|
| Plan antes de cargar | 20 insumos y 8 ramos como «ya existen», 2 ramos nuevos y 1 problema, explicado en palabras de florista con el nombre de la flor que falta |
| Carga | Se crearon solo los 2 ramos nuevos, con su foto. El ramo inválido quedó fuera y no hubo duplicados |
| Sincronización | La cuenta ficticia A recibió los 2 ramos nuevos y sus fotos |
| Segunda carga del mismo archivo | 20 insumos y 10 ramos como «ya existen», el mismo problema y 0 altas; el botón de carga quedó deshabilitado |

El paquete y las capturas se conservan en la carpeta privada.
