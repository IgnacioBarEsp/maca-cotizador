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
| Carga del paquete real en la cuenta de prueba y llegada al Galaxy S21 | PASS | Ver «Carga del paquete real en QA» (tarea 3.2) |

## Carga en QA con un paquete ficticio, 28 de noviembre de 2026

QA desplegado desde `1695edf` (cotizador con la revisión 8.1 y este cambio). Paquete `maca-catalogo` v1 armado solo con datos ficticios: los 20 insumos y los 8 ramos del [catálogo de demostración](catalogo-demo-cotizador.md), ya cargados antes por las pantallas, más 2 ramos ficticios nuevos con foto y 1 ramo inválido a propósito, con un insumo que no existe. Se cargó desde la web con la cuenta ficticia B.

| Paso | Resultado |
|---|---|
| Plan antes de cargar | 20 insumos y 8 ramos como «ya existen», 2 ramos nuevos y 1 problema, explicado en palabras de florista con el nombre de la flor que falta |
| Carga | Se crearon solo los 2 ramos nuevos, con su foto. El ramo inválido quedó fuera y no hubo duplicados |
| Sincronización | La cuenta ficticia A recibió los 2 ramos nuevos y sus fotos |
| Segunda carga del mismo archivo | 20 insumos y 10 ramos como «ya existen», el mismo problema y 0 altas; el botón de carga quedó deshabilitado |

El paquete y las capturas se conservan en la carpeta privada.

## Carga del paquete real en QA, 28 de noviembre de 2026

Después de cerrar las capturas del cotizador (#112), Ignacio cargó el paquete real desde la web de QA con la cuenta ficticia B. Luego se revisó en el Galaxy S21, con la cuenta ficticia A y el APK `634e994`. Aquí solo constan conteos; las capturas quedan en la carpeta privada.

| Paso | Resultado |
|---|---|
| Carga en la web | «Se cargaron 24 flores e insumos y 22 ramos (22 con foto)» y la barra en «Todo guardado» |
| Llegada al S21 | 33 ramos: los 22 del paquete y los 11 ficticios que ya tenía la cuenta de prueba. 45 flores e insumos: los 24 nuevos y los 21 ficticios. Las fotos reales aparecieron en las tarjetas |
| Insumo repetido por nombre | Uno de los 25 insumos del paquete se llamaba igual que uno ficticio que ya existía. La carga lo tomó como «ya existe» y no lo duplicó, como prevé el plan |

**Lo que implica para el piloto.** En una cuenta que ya tenga insumos, un ramo del paquete usa el insumo existente con el mismo nombre y conserva el precio de ese insumo. La cuenta definitiva de MACA empieza vacía, así que el piloto no tiene este cruce. Si algún día se carga sobre un catálogo con datos, conviene revisar antes los precios de los insumos que el plan marque como «ya existe».

