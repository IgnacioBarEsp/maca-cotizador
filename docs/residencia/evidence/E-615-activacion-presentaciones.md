# E-615 · Compatibilidad de la activación

[#615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615).

Worker D1 de ensayo. `vitest run test/pricing.test.ts test/workshop-backup.test.ts` completó 17 pruebas. El tipado también pasó.

- La cabecera o el cuerpo con protocolo de transporte 4 recibe actualización requerida. La app obtiene 5 como versión mínima y el Worker conserva los datos.
- Una operación de precios guardada con protocolo 4 se acepta desde transporte 5 cuando su revisión coincide. Reenviarla no repite el cambio. La revisión atrasada conserva el resultado de conflicto y un par de precios inválido se rechaza.
- El historial anterior de precios conserva las reglas de las versiones previas.

La entrada [#594](https://github.com/IgnacioBarEsp/maca-cotizador/issues/594) y las revisiones [#611](https://github.com/IgnacioBarEsp/maca-cotizador/issues/611) están cerradas. [#621](https://github.com/IgnacioBarEsp/maca-cotizador/issues/621) publicó «Actualizar» en transporte 4 con escrituras nuevas en pausa. La sonda del [despliegue 50657055274](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50657055274) comprobó el bundle y la API del taller.

El candidato incluye [#609](https://github.com/IgnacioBarEsp/maca-cotizador/issues/609). La prueba en iPhone físico queda diferida por instrucción de Ignacio. La publicación del lector 5 en pausa y su sonda real son pasos de entrega posteriores a la revisión del candidato.


| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Entrada «Actualizar» del v1.17. Se conserva la pantalla aprobada para P-116. |
| Huecos y ubicación | La acción continúa en la entrada que detecta una versión anterior, a un toque. |
| Alcance | Recarga el mismo taller. La cola de trabajo permanece en el navegador. |
| Símbolo | «Actualizar» conserva el texto y el destino de la entrada publicada. |
| Familia | Se reutiliza el estado de #594 y el aviso de pausa de #621. [Contraste previo](E-621-actualizar-antes-del-corte.md). |


## Ensayo del lector de versión 5

Worker 81/81 y TypeScript en verde. El envío con sobre versión 4 recibe 426 y mantiene la base. Una operación de precios guardada con versión 4 se acepta en el nuevo sobre, conserva la revisión y al repetir devuelve el mismo registro. La pausa rechaza nuevas escrituras de presentación y conserva los datos consultables. Las 65 pruebas de sincronización compartida incluyen los estados de actualización y la cola pendiente.

El ensayo del workflow con servicios ficticios pasó 41 pruebas de publicación y reversión. La preparación acepta el protocolo anterior y publica el lector 5 con escrituras pausadas. La activación explícita exige estado `pausa`, revisión 1 e identificador exacto del Worker anterior. Una publicación normal posterior exige estado `activo`. Si falta la marca, es distinta o está duplicada, el paso termina antes de migrar. Las dos entradas de despacho son excluyentes. La activación revierte al lector pausado verificado. D-063 contiene el procedimiento y el entorno ya aprobado.

La comprobación integrada del Worker en D1 ficticia pasó 97 pruebas de cola, autorización, rechazo, respaldo, restauración y operaciones de catálogo. Las 28 pruebas seleccionadas de salud, precios y pausa repitieron esas comprobaciones tras añadir el estado al workflow. La sonda agrega versiones y estado, sin datos del taller. Conserva la respuesta 401 y los controles de Personas. La revisión independiente confirmó ambos pasos y las rutas de unión con la misma pausa. Cerró con cero Blockers y Majors.

La exportación web de protocolo 5 completó `test-merge-materials-609.mjs` en Edge PC y WebKit móvil con datos ficticios. Pasaron selección de origen, previsualización, recibo, deshacer, conflicto con estado conservado, recuperación tras recarga, control por rol, y el retiro y recuperación con ACK exactos. El guion verifica también el foco de retorno. La selección A y los estados de interfaz tienen sus referencias de contraste en [E-609](E-609-union-presentaciones-v117.md) y [E-621](E-621-actualizar-antes-del-corte.md). Expo emitió un aviso de precedencia de `FORCE_COLOR` sobre `NO_COLOR` durante la exportación local.

La suite completa de la app pasó 3.108 pruebas Vitest y 63 comprobaciones de scripts. La revisión de dependencias del Worker reportó cero avisos. La de app reportó once señales preexistentes. Las dos altas corresponden al mismo aviso de Zod en la CLI de Expo. La CLI se usa en la compilación, queda fuera del paquete web y no recibe datos del taller. El candidato conserva los archivos de dependencias. El seguimiento transversal corresponde a [#232](https://github.com/IgnacioBarEsp/maca-cotizador/issues/232).

La sonda real del lector 5 debe terminar en verde antes de solicitar la segunda publicación. Las operaciones etiquetadas y las fichas usadas por las pruebas son ficticias.
