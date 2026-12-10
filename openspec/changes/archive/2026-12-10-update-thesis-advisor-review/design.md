# Design

## D1. Un solo corte: 8 de diciembre de 2026

El capítulo V y el VI adoptan el mismo corte. Lo integrado en `main` hasta esa fecha se describe como verificado o parcial según su evidencia; lo que no tiene evidencia queda pendiente.

## D2. El capítulo VI reporta solo lo medido

Las cifras del capítulo VI salen de las suites ejecutadas el 8 de diciembre sobre `main` (`e22c405`), de E-020, de E-034 a E-036 y de D-050. El tiempo, la usabilidad, el piloto y el impacto siguen pendientes; el texto vigente usa «(por revisar)» en los lugares clave. Los dos tiempos de la línea base se presentan como parciales y sin mediana.

## D3. La portada no entra a Git

Los datos de la portada (número de control y nombres de los asesores) se pasan al exportador con `--cover` desde `docs/residencia/private/tesis/portada.json`, ignorado por Git. El texto versionado sigue nombrando a las personas de MACA por su rol.

## D4. Nombre de la carrera

Se usa el de la carta de presentación del ITESZ y del reporte preliminar: «Ingeniería en Tecnologías de la Información y las Comunicaciones».

## D5. Formato de la tesis de ejemplo del ITESZ

Ignacio pidió el 8 de diciembre de 2026 cotejar fuente, tamaño, APA y estructura con el formato del ITESZ y la tesis de ejemplo. Se adoptan del ejemplo la sangría de primera línea, la página propia de los capítulos I a VI y de los Anexos con su título en Arial negrita de 36 puntos (las conclusiones, las competencias y las fuentes no la llevan, igual que en el ejemplo), los pies de tabla y figura en 10 puntos y la portada con etiquetas en negritas. Ignacio eligió la portada del ejemplo con logotipos y dejó para después la de sus portadas de clase. Los logotipos se leen de rutas del JSON privado y no se versionan. Se conserva APA 7: ningún formato del ITESZ consultado fija el estilo de citas y la bibliografía numerada del ejemplo no se adopta. Los títulos internos conservan la negrita, que el ejemplo no usa, porque distinguen los niveles del índice.

## D6. Anexos y rubros pendientes del Anexo XXVIII

El glosario pasa a ser el Anexo A dentro de un capítulo de Anexos. El manual de usuario, la carta de autorización de la empresa (rubro 17) y los registros de productos (rubro 18) quedan como Anexos B a D con `[PENDIENTE: …]`. Las actividades sociales (rubro 13) quedaron en §6.7 con su marcador hasta que el autor confirmó, el 8 de diciembre, que no hubo ninguna; la sección se retiró porque el rubro solo aplica «si es el caso». Nada de eso se redacta sin el dato de Ignacio o de MACA.

## D7. Lenguaje llano, figuras reales y fuentes de MACA

Ignacio pidió el 8 de diciembre de 2026 quitar la jerga que no se explica sola y las señales evidentes de texto generado: las palabras *SHALL* y *WHEN/THEN* del resumen, el formato de código, los diagramas hechos con guiones y las rayas largas. El texto de la tesis no lleva formato de código: los identificadores quedan como texto, los nombres de archivo, comandos y cambios se describen en español, y los términos en inglés se explican en su primer uso o en el glosario. Las Figuras 2.1, 2.2 y 4.1 pasan a imágenes con el estilo de la Figura 5.3 y texto de al menos 8 puntos impresos; su texto alternativo queda en la descripción de la imagen y ya no se repite como pie. La especificación de ejemplo del capítulo IV se presenta traducida.

También pidió considerar el proceso de diseño, los mensajes de WhatsApp con MACA, el formulario y la propuesta de agosto. Se incorporan como comunicaciones personales citadas por rol: el formulario del 12 de agosto (propósito y eslogan), la propuesta del 22 de agosto y su recepción, los videos del 31 de agosto y las opiniones sobre las demostraciones (§6.5), marcadas como opiniones y no como mediciones. A su pregunta sobre las correcciones, §5.6 reúne en una tabla los problemas encontrados y cómo se resolvieron, con la sección que los documenta. La página de catálogo para clientes aparece solo como posibilidad adicional de la propuesta. A su pregunta sobre la orquestación de asistentes, §4.5.3 describe el reparto entre Claude, Codex, OpenCode, Antigravity y los modelos locales, el relevo cuando se agota una cuota, la regla de no enviar datos privados a modelos externos y el equipo en que corren los modelos locales. También pidió mencionar Project Engineering OS y revisar si la metodología fue ágil. No lo fue: no hubo iteraciones fijas ni entregas de software en uso a MACA, la colaboración con las floristas se redujo a propósito (D-027) y el reporte preliminar planea etapas con revisión de avance; por eso §4.2.1 sigue diciendo iterativo e incremental. La nueva §4.2.2 describe Project Engineering OS, su proyecto de código abierto, como la base que fijó las reglas de trabajo antes del primer cambio del producto. Él dio el congreso y la fecha; el nombre completo, el título de la ponencia y la modalidad se tomaron de la invitación del comité organizador (CONASIE 2026, Universidad de Córdoba, 24 de septiembre de 2026, a distancia), y la referencia enlaza las diapositivas publicadas en su repositorio. A su pedido, la Figura 5.9 muestra la evolución de Cotizar y Catálogo con capturas versionadas de datos ficticios (E-014, E-032 y E-034); la página de catálogo para clientes no se ilustra porque no forma parte del sistema registrado. Una pasada editorial final corrigió las menciones vencidas de la sesión del 2 o 3 de diciembre y quitó detalles menores, como un código de respuesta del servidor, el conteo de cambios de una prueba y los reintentos del arnés.

## Riesgos

- Convertir evidencia técnica en impacto: cada apartado distingue verificado, parcial y pendiente.
- Datos privados: revisión adversarial con prohibición de abrir imágenes y carpetas privadas.

El 8 de diciembre se quitaron del texto exportado las notas dirigidas al autor o al asesor: la leyenda de «versión de avance» de la portada, el «pendiente de confirmación del asesor interno» del título (la tesis lo da por conservado y la confirmación se pide de palabra), la mención de los capítulos aprobados por PR y las frases que atribuían elecciones al residente, que pasan a impersonal.

También el 8 de diciembre, a pedido del autor, la tesis dejó de leerse como lista de faltantes: el resumen describe el proyecto (problema, objetivo, método, lo construido y el avance) sin cifras de pruebas ni claves internas, y las marcas `[PENDIENTE: …]` se sustituyen por redacción de avance con `(por revisar)` solo en los lugares clave (resumen, introducción, hipótesis, alcance por completar, conclusiones 3 y 8, agradecimientos y anexos). Las reglas del resumen, del capítulo VI, de los anexos y del título se ajustan en la especificación delta.
