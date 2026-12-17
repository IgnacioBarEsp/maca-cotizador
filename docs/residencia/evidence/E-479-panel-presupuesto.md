# Panel Por presupuesto · #479

17 de diciembre de 2026 · [#479](https://github.com/IgnacioBarEsp/maca-cotizador/issues/479) · [F-04](../ux/10-flujos.md) · [P-92](../ux/11-galeria.md) · [Inicio](E-476-inicio-cotizar.md) · [Cálculo](E-478-presupuesto.md).

Ignacio eligió el HTML v1.17. La cuadrícula actual no ofrece la misma información por tamaño. Una etiqueta distinta no resuelve el orden ni la selección.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-92. Por presupuesto del HTML v1.17. |
| Huecos | Volver y título. Monto, cuatro atajos y separación. Resultados con importes. Inicio libre al pie. |
| Alcance | Cada atajo refresca el resultado. Una fila elige su tamaño. No hay cobros ni escrituras. |
| Símbolo | La miniatura identifica el ramo. El texto distingue sugerencia y faltante sin depender del color. |
| Familia | Papel, tinta, tipografías y enlaces del HTML elegido. Foco, temas, texto al doble y objetivos de al menos 48 px. |

La referencia mide 320 px útiles a 360. El campo empieza a 221,89 px y mide 50 px de alto. La fila de atajos comienza a 287,89 px y mide 48 px. Los resultados empiezan a 368,89 px. A 1160 px el contenido se centra en una columna de 760 px, los resultados empiezan a 424,69 px.

Se repitió la medición tras descubrir que navegar restablecía el tema en el HTML. El segundo conjunto conserva 60 capturas y mediciones privadas. Son tres estados por tema en diez anchos. Se comprobó el color del contenido tras cada transición. Los importes corresponden a insumos inventados para la prueba.

## Resultado en Edge

- El campo y los cuatro atajos muestran tamaño, referencia, mínimo, última venta elegible o ausencia y sugerencia o faltante.
- Un monto inválido elimina las filas anteriores y el catálogo sin costos ofrece acceso a los insumos.
- La selección de tamaño y el inicio libre emiten una única petición con el taller y el presupuesto correspondientes.
- Al cambiar la sesión se vacían monto y resultados, y al ampliar se separan el importe y el nombre en ambos temas.

La prueba de teclado inicial no pudo abrir insumos con Enter. Se corrigió el rol de la acción interna. La primera matriz verde medía contenedores y ocultaba un defecto grave. A 320 px y texto al doble los nombres y los importes se cruzaban. La revisión independiente lo confirmó. La nueva comprobación de rectángulos falló en tres filas antes de la corrección. Al separar la columna sin contraer el texto pasó el mismo recorrido. Se corrigieron también el espacio del título en anchos intermedios, el alto del vacío, el marco, la sombra, el foco nocturno y el respaldo al fallar una foto. La prueba espera dos cuadros y comprueba una sola solicitud por activación.

La cuarta ejecución pasó y se revisó de forma independiente. Tras explicitar el borde de cero para el tipo de imagen se repitió la prueba completa. PASS en 72 combinaciones y 144 capturas privadas antes y después del desplazamiento. Anchos 320, 360, 390, 768, 850, 851, 911, 912, 1024 y 1160 en ambos temas. Tres estados y cuatro combinaciones adicionales con texto al doble en los mismos tres estados. En los 60 pares a escala normal el inicio y ancho del panel, el inicio del campo y el de los resultados difieren a lo sumo 0,02 px del HTML. El alto de resultados coincide dentro de 2 px. Sin solicitudes externas, mensajes de error o avisos del navegador. No se afirma igualdad de píxeles.

## Revisión y límites

Revisión independiente de código y diseño sin hallazgos graves pendientes. Se registran tres menores en [descartadas](../descartadas.md). Concordancia de encabezados del original, explicación compartida entre monto vacío e inválido y foco al regresar en el ensayo. El control del importe usa teclado decimal. El caso usual desde el inicio necesita tres toques con un atajo. La apertura se verifica hasta la petición de receta. El ensayo no cobra ni escribe.

Tipos correctos, 2016 pruebas de aplicación y 63 de scripts. Los paquetes de ensayo web y Android con acceso restringido excluyen la ruta del laboratorio. Se comprobó Android como exportación JavaScript. No prueba APK ni teléfono. Reversión mediante PR para retirar la pantalla y su ensayo. Se conservan el inicio y el lector de presupuesto, sin cambios de datos ni activación en producción.

Preparación 13/13. Constructor 62/62. Project OS conforme dos veces, OpenSpec estricto 44/44 antes de archivar. Doctor 14 PASS, 2 WARN por árbol de trabajo y revisión de deuda en GitHub, 13 SKIP. Metro reconstruye la caché aislada. El color forzado afecta al formato de consola y Git indica normalización de finales de línea.
