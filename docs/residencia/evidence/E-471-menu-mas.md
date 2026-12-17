# Más · #471

17 de diciembre de 2026 · [#471](https://github.com/IgnacioBarEsp/maca-cotizador/issues/471). [F-15](../ux/10-flujos.md), [P-89](../ux/11-galeria.md), [descarga P-84](E-457-accion-android.md) y [alternativas aplazadas](../descartadas.md).

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-89. Menú Más del único HTML v1.17 aprobado. Una corrección de rótulo no recupera el orden y los grupos desde las pestañas anteriores. |
| Huecos | La fila agrupa título y explicación. La línea fina distingue filas sin tarjetas adicionales. |
| Alcance | Toda la fila es accionable. Cada acción tiene un destino. Descargar queda tras Ayuda y recorrido. |
| Símbolo | Iconos decorativos junto a texto, flecha de entrada y adorno fuera del orden de lectura. |
| Familia | Usar los tamaños de la referencia en las dos familias de letra y el fondo de cada tema. Mantener los objetivos de 48 px, foco visible y reflujo al doble. |

En el diseño anterior las acciones están repartidas entre Hoy y Ajustes. La referencia pide Cotizar, Agenda, Clientes y Más. Se aísla primero el cuerpo de Más. La barra general y el montaje de los destinos en la navegación de producto corresponden a la integración.

## Alcance y decisiones

P-89 reproduce el cuerpo. La pantalla completa con la marca y las cuatro pestañas se comprueba en [#472](https://github.com/IgnacioBarEsp/maca-cotizador/issues/472). Los destinos llegan al anfitrión como peticiones. No se afirma que sus pantallas estén conectadas. La interfaz no concede acceso. El anfitrión debe proporcionar solo el estado de la sesión actual y comprobar permisos al abrir el destino y al operar. Mi página sin permiso solicita la explicación de acceso al catálogo.

La regla anterior de cinco pestañas excluía «Más» y el glosario prohibía «registros». Prevalece la selección expresa del HTML. Dos excepciones en P-89, el título «Más» en `More117.tsx` y «Recuperar registros y pedidos cancelados» en `moreMenu117.ts`. Se probaron textos ampliados y archivos distintos para que el control siga rechazando usos fuera de alcance. Las filas conservan borde, texto y flecha. Se admite el reflujo al ampliar. La flor decorativa se aparta al duplicar el texto para dar prioridad a la lectura.

## Revisión independiente

La primera revisión encontró dos problemas mayores. Al enfocar una fila faltaba el subtítulo. Ahora el nombre accesible incluye la ayuda y, si corresponde, el permiso que falta. El segundo hallazgo fue una posible pérdida de margen cuando una barra de desplazamiento resta ancho. Se pasó a medir el contenedor. Los dos menores pedían registrar la discrepancia de vocabulario y comprobar el tabulador, el foco y el paso a dos columnas.

La segunda revisión independiente cerró los dos mayores y los dos menores. La ejecución final en Edge conservó 20 capturas privadas y mediciones en `471-edge4`. No quedaron hallazgos abiertos en este alcance.

## Contraste en Edge

Se conservaron en el laboratorio privado ocho capturas del HTML y las medidas CSS en `471-reference`. La primera versión usó fondo liso. La siguiente recuperó los degradados de la referencia mediante el fondo compartido. Las capturas nuevas cubren principio y final en ambos temas. Las mediciones de la primera fila descuentan la barra superior de 69 o 85 px, pendiente de composición. Las coordenadas se expresan en píxeles CSS.

| Ventana | X | Y desde inicio del cuerpo | Ancho | Alto HTML | Alto aplicación |
|---|---:|---:|---:|---:|---:|
| 320 × 800 | 20 | 80,97 | 280 | 100,77 | 100,78 |
| 360 × 800 | 20 | 88,25 | 320 | 80,52 | 80,53 |
| 1024 × 900 | 27 | 132,59 | 461 | 89,22 | 89,23 |
| 1160 × 900 | 95 | 132,59 | 461 | 92,16 | 92,16 |

La altura difiere a lo sumo en 0,016 px en esa fila. El redondeo tipográfico y el origen del fondo aislado impiden dar por idéntica la pantalla completa. La prueba comprueba una columna a 850 px, dos a 851 con separación de 48 px y márgenes de 20 a ambos lados en un contenedor de 344 px dentro de una ventana de 360. A 320 px con texto al doble la descarga queda completamente visible al final del desplazamiento. Sin desbordamiento lateral ni filas de menos de 48 px. Se probaron Tab, contorno de 3 px y Enter. La comprobación del nombre accesible en Edge no reemplaza el ensayo de lector en teléfono, aplazado por Ignacio.

## Acciones

- Sin autorización para administrar ni Papelera disponible, Edge no encontró Personas del taller, su contador ni Papelera.
- Con administración, Edge comprobó una solicitud y tres solicitudes con sus formas correctas y Papelera en el orden elegido.
- Cada fila entregó su petición una sola vez, con la primera por teclado y las siguientes por puntero, y Mi cuenta cambió entre acceso y nombre.
- Descargar APK para Android quedó después de Ayuda y recorrido, sin consulta previa, con un fallo temporal y un reintento sin versión estable.

La prueba intercepta la consulta a GitHub con respuestas 503 y lista vacía. No publica ni instala archivos. No hubo solicitudes ajenas al recorrido ni errores de página. Un toque por fila desde Más. Descargar y reintentar, dos.

## Verificación y reversión

Tipos correctos, 1971 pruebas de aplicación y 63 de scripts. Constructor 62 de 62, segunda comprobación de Project OS estable. Doctor con 14 PASS, cero FAIL, dos WARN por cambios en curso y falta de sincronización remota del doctor, y 13 SKIP sin atribuirles éxito. Las advertencias de Git sobre conversión de finales de línea en Windows son de normalización. Sin dependencias nuevas.

La exportación web con la configuración ordinaria produjo dos paquetes JavaScript. Ninguno contiene las marcas de la pantalla, el nombre de la cuenta sintética ni el anfitrión de ensayo. Para revertir, retirar el componente y el ensayo mediante PR, repetir la exportación y verificar la entrada original. El navegador distribuido no se modificó. No hay migración ni cambios de datos.
