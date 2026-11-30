# E-019 — Ajustes (#126)

## Alcance comprobado

- PASS · `npm run sdd:ready:propose -- --issue 126` obtuvo 13 PASS, 0 FAIL y 0 EXCEPTION. El gate confirmó la Historia Original, la Enriquecida y el bloque `project-os-readiness:pre-propose` del [issue #126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126) en Residencia MACA 2026.
- PASS · El prototipo v4 se revisó en el navegador, con las pantallas 1 (Ajustes), 7 (Preferencias), 12 (menú de Catálogo) y la barra de cinco pestañas.

## Línea base

`npm test` ejecutado el 29 de noviembre de 2026 en `4fe21a5`, antes de editar la app.

| Paquete | Archivos de Vitest | Pruebas de Vitest | Pruebas de Node | Resultado |
|---|---:|---:|---:|---|
| App | 32 | 267 | 9 | PASS |
| Shared | 9 | 93 | — | PASS |

- WARN · Faltaban las instalaciones locales de App y Shared. `npm ci --no-audit --no-fund` restauró las versiones fijadas y npm avisó que `glob@11.1.0` está obsoleto. Los archivos de dependencias conservaron su contenido.

## Barra de cinco pestañas y rutas

- PASS · Las cinco etiquetas están en el orden aprobado y cada pestaña tiene una pantalla de entrada. La ficha conserva su lista, búsqueda, alta y edición. La cotización vuelve a la ficha en Clientes.
- PASS · La barra de marca abre la cuenta dentro de Ajustes. La corrección R-01 agrega la identidad del pedido a los datos internos del aviso. Su texto sigue siendo genérico. Las pruebas cubren el despacho al iniciar y en primer plano, A sustituido por B, turnos reordenados y retiro de avisos presentados obsoletos. Los avisos sin un único pedido activo abren la agenda.
- PASS · R-03 ejecuta los listeners reales que registra la app en un `BackHandler` simulado. Comprueba Preferencias → Ajustes → Cotizar y Desde un ramo → Cotizar. El siguiente recorrido físico queda registrado en la sección de capturas.

## Ajustes

- PASS · Las cuatro filas con dato usan los datos de la app; «Ayuda» lleva solo su nombre, como en el prototipo v4 y en la excepción de la spec (revisión adversarial, Q-03). Con un catálogo ficticio, se omite un ramo sin receta calculable y el siguiente muestra «$200 de costo → $500» con «× 2.5». Sin ramo calculable aparece «Tu costo × 2.5».
- PASS · Precios y descuentos conserva el límite de diez referencias. El aviso de mantenimiento y el de borrador usan el nombre nuevo. El guardado de reglas conserva las referencias y una cotización nueva toma la vigencia de 10 días y el anticipo de 0 % de la prueba.
- PASS · El estado de guardado y los avisos permanecen en la cuenta. La revisión local del guardado está en Ayuda. La prueba de vocabulario detecta los tres nombres anteriores en títulos, etiquetas y avisos.
- PASS · Siete suites dirigidas, 136 pruebas. App pasó `tsc --noEmit`.

## Catálogo y carga desde Excel

- PASS · «⋯» ofrece agregar un ramo o una flor e insumo según la pestaña y «Cargar desde Excel». El menú se despliega bajo el encabezado para que los controles queden dentro del área táctil en Android. El destino se quitó de Ajustes.
- PASS · El asistente usa el listón de Pedidos y tres pasos. Un plan vacío o con error general impide avanzar. Catálogo recibe el resultado de la carga. Se conservaron las validaciones, los listados de filas con errores y nombres repetidos y la carga web del catálogo completo.
- PASS · El selector web conserva CSV, TSV, texto y el catálogo completo. En la sección 4 se conectó el selector de documentos incluido en Expo SDK 57 para abrir CSV, TSV o texto en el teléfono. El pegado desde Excel sigue disponible en ambos.
- PASS · Cinco suites dirigidas, 116 pruebas. App pasó `tsc --noEmit`.

## Preferencias en este teléfono

- PASS · Por defecto vibra, los avisos están apagados y el movimiento sigue al teléfono. Al abrir una instalación anterior se conserva el aviso habilitado leyendo la marca local anterior y escribiéndola en SecureStore. Las pruebas recrean los adaptadores para comprobar la persistencia en SecureStore y `localStorage`.
- PASS · La preferencia local o la del sistema pueden reducir el movimiento. Con vibración apagada se omiten las llamadas nativas. Apagar los avisos retira los programados y presentados, y evita programar otros. Al activarlos se solicita permiso solo si el sistema todavía no tiene una decisión.
- PASS · R-03 prueba el manejador de sesión con almacén, motor y red espiados. Conserva los registros y la bandeja, y no llama a la red. R-08 y Q-02 desactivan los avisos en web y sin cuenta, muestran el motivo y excluyen avisos inactivos del resumen.
- PASS · m-01 cubre cuatro combinaciones de reducción de movimiento. m-02 conserva el apagado al volver a la versión anterior con la marca local `orderReminders`. R-07 comprueba que rechazos y conflictos nombran Reglas de tus cotizaciones o Precios y descuentos según los campos.
- PASS · Cinco suites dirigidas de preferencias, Atrás y avisos de cuenta, 37 pruebas. App pasó `tsc --noEmit`.
- Pendiente #127 · R-02, animaciones del pulgar y del indicador de carga durante la hidratación.
- Q-01 · Se conserva el selector nativo con su aviso y el pegado si falta el módulo. El cambio a la API pública con dependencia declarada queda para otro issue.
- PASS · Once suites dirigidas, 115 pruebas. App pasó `tsc --noEmit`. Se probó el adaptador nativo de Excel con datos ficticios y se conservaron los manifiestos y lockfiles.

## Contrato visual

- PASS · Se resolvieron los dos enlaces desde el [README principal](../../../README.md) al [índice de residencia](../README.md) y de ahí al [contrato visual](../ux/07-contrato-visual.md). También se resolvió el enlace del contrato a E-019.
- PASS · R-04 usa líneas sólidas calculadas sobre la crema. El contrato revisa los tokens y los componentes y estilos del kit que usan las pantallas nuevas. Doce mutaciones sobre copias de archivos detectan mayúsculas, etiquetas sobre el título, opacidad, interletrado negativo, punto final, píldoras o recortes.
- PASS · R-09 verifica el contraste de la pista apagada frente a la crema y al pulgar de papel. R-10 agrega el listón de MACA a Reglas y Ayuda, con acciones principales en tinta.
- PASS · Tres suites dirigidas, 121 pruebas. App pasó `tsc --noEmit`.

## Galaxy S21 y Edge a 360 px

- WARN · Se retiraron las cuatro capturas anteriores porque incluían la configuración operativa del catálogo sembrado. Las tareas 1.2 y 6.1 se quedaron abiertas para repetir el recorrido y la comparación con datos inventados.

## Pruebas completas

Ejecutadas el 29 de noviembre de 2026 sobre la rama, con las correcciones de esta revisión.

| Paquete | Archivos de Vitest | Pruebas de Vitest | Pruebas de Node | Resultado |
|---|---:|---:|---:|---|
| App | 38 | 320 | 9 | PASS |
| Shared | 9 | 93 | — | PASS |

- PASS · App pasó `tsc --noEmit`. `npm run openspec:validate` validó 18 de 18. Frente a la línea base no se perdió ninguna prueba: App pasó de 267 a 320 en Vitest y Shared quedó en 93.
