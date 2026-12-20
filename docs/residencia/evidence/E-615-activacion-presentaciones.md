# E-615 · Compatibilidad de la activación

[#615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615).

Worker D1 de ensayo. `vitest run test/pricing.test.ts test/workshop-backup.test.ts` completó 17 pruebas. El tipado también pasó.

- La cabecera o el cuerpo con protocolo de transporte 4 recibe actualización requerida. La app obtiene 5 como versión mínima y el Worker conserva los datos.
- Una operación de precios guardada con protocolo 4 se acepta desde transporte 5 cuando su revisión coincide. Reenviarla no repite el cambio. La revisión atrasada conserva el resultado de conflicto y un par de precios inválido se rechaza.
- El historial anterior de precios conserva las reglas de las versiones previas.

La entrada [#594](https://github.com/IgnacioBarEsp/maca-cotizador/issues/594) y las revisiones [#611](https://github.com/IgnacioBarEsp/maca-cotizador/issues/611) están cerradas. [#621](https://github.com/IgnacioBarEsp/maca-cotizador/issues/621) publicó «Actualizar» en transporte 4 con escrituras nuevas en pausa. La sonda del [despliegue 50657055274](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50657055274) comprobó el bundle y la API del taller.

Queda pendiente el candidato integrado de [#609](https://github.com/IgnacioBarEsp/maca-cotizador/issues/609), el ensayo de reversión conservando un lector 5, la publicación del lector 5 en pausa y su sonda real. La versión del lector queda registrada antes de levantar la pausa. WebKit móvil y Edge PC son las pruebas de entrega. El iPhone físico queda diferido.


| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Entrada «Actualizar» del v1.17. Se conserva la pantalla aprobada para P-116. |
| Huecos y ubicación | La acción continúa en la entrada que detecta una versión anterior, a un toque. |
| Alcance | Recarga el mismo taller. La cola de trabajo permanece en el navegador. |
| Símbolo | «Actualizar» conserva el texto y el destino de la entrada publicada. |
| Familia | Se reutiliza el estado de #594 y el aviso de pausa de #621. [Contraste previo](E-621-actualizar-antes-del-corte.md). |


## Ensayo del lector de versión 5

Worker 81/81 y TypeScript en verde. El envío con sobre versión 4 recibe 426 y mantiene la base. Una operación de precios guardada con versión 4 se acepta en el nuevo sobre, conserva la revisión y al repetir devuelve el mismo registro. La pausa rechaza nuevas escrituras de presentación y conserva los datos consultables. Las 65 pruebas de sincronización compartida incluyen los estados de actualización y la cola pendiente.

El ensayo del workflow usa servicios ficticios. La etapa de preparación permite publicar el lector 5 con escrituras pausadas. La etapa de activación exige la marca y el identificador exactos de la versión anterior. Si falta la marca o hay un valor distinto o duplicado, el paso termina antes de migrar. La reversión exige ese mismo lector verificado. Vigencia y costo corresponden a D-063 y al entorno ya aprobado del taller.

La sonda real del lector 5 debe terminar en verde antes de solicitar la segunda publicación. Las operaciones etiquetadas y las fichas usadas por las pruebas son ficticias.
