# E-629 · Reunir y separar fichas v1.17

[#629](https://github.com/IgnacioBarEsp/maca-cotizador/issues/629) · [F-10](../ux/10-flujos.md) · [P-133](../ux/11-galeria.md).

## Revisión visual

| Revisión visual | Decisión |
| --- | --- |
| Elegido por Ignacio | HTML v1.17 exacto, P-133. Desde Clientes, comparar y reunir o mantener toma dos toques. Separar toma cuatro desde la ficha reunida. |
| Huecos | Poner los datos juntos en Comparar fichas. Fichas reunidas conserva el acceso al historial desde Clientes y la ficha; la confirmación detalla la separación. |
| Alcance | El acuse habilita Deshacer. El foco aterriza en Deshacer mientras dure el aviso y Volver regresa a la acción visible. |
| Símbolo | Botones y enlaces conservan sus rótulos del HTML. Los folios se consultan al expandir el detalle. |
| Familia | Conserva Controles y hojas v1.17. La app usa datos reales y preserva los vínculos originales. |

Revisión independiente del HTML con datos ficticios en Edge y WebKit 360 × 800, texto al 100 % y 200 %. El aviso original caduca a siete segundos y pierde foco. Se conserva su posición, se enfoca y queda disponible al usarlo. Volver desde separar retorna a un control visible. La UX conectada se revisará con la misma referencia antes de publicar.

[Comparación WebKit al 200 %](../ux/propuestas/reunir-separar-fichas-629/webkit-200-629-comparar-fichas.png) · [Confirmación Edge al 100 %](../ux/propuestas/reunir-separar-fichas-629/edge-100-629-confirmar-separacion.png) · [Resultado Edge al 200 %](../ux/propuestas/reunir-separar-fichas-629/edge-200-629-fichas-separadas.png).

DoR aprobado 13/13 después de publicar y cerrar #566. El iPhone físico quedó diferido.

## Primera comprobación integrada

- El Worker local con D1 pasó las cinco pruebas del flujo y los 65 casos de sincronización de Club. Se corrigió el límite de SELECT compuestos de D1 sin cambiar las referencias de fichas, pedidos o cotizaciones. La lectura de Club incluye IDs reales y alias anteriores. Seis pruebas de dominio cubren sellos usados con atribución incierta, sin canje activo y con canje deshecho.
- Aislamiento, retención y respaldo sumaron 44 aprobadas. workerd emitió el aviso previsto de cancelación al ensayar retención y respaldo. La configuración de dos fases pasó 92 pruebas, con Git Bash al inicio del PATH local en Windows.
- WebKit 360 × 800 al 200 % mostró Comparar fichas con los folios ficticios y Volver encima del título. El primer intento de Deshacer invertía la referencia a su recibo. Otro hallazgo fue que la barra tapaba el aviso y la confirmación. En la segunda ejecución estricta, Deshacer, Volver y Separar aceptaron toques reales, y el rechazo por sellos conservó la unión.
- La segunda ejecución recuperó cada historial sin mover los registros de pedido y cotización. Quedaron pendientes el foco visible tras Volver y tras Deshacer la sugerencia, y la recuperación del acuse al recargar. El cierre requiere otro recorrido con el candidato exacto.

## Acuse perdido y recarga

El ensayo R5 `index-393480a9cac859718ee3a572b03d0da1.js` en Edge y WebKit a 200 % aplicó Mantener separadas y cortó la primera respuesta. Al recargar con la misma IndexedDB, la sesión cambió y la lectura recuperó el acuse de Deshacer. Hubo un solo POST antes de tocar. Deshacer registró un POST, restituyó la sugerencia y limpió el diario. Los datos de taller, época y clientas fueron ficticios. [Acuse recuperado en WebKit](../ux/propuestas/reunir-separar-fichas-629/webkit-200-acuse-recuperado.png) · [Deshacer aplicado en Edge](../ux/propuestas/reunir-separar-fichas-629/edge-200-acuse-deshacer-aplicado.png).

## Candidato para publicación

- TypeScript de app, Worker y compartido aprobados. Lint de las superficies web modificadas y 26 pruebas de transporte y flujo aprobados. El recorrido estricto completo en Edge de escritorio y WebKit de 360 × 800 pasó al 100 % y al 200 %. El ajuste focal R6 `index-9c3515dd72c4634d8fe81d3eca64c67c.js` pasó en ambos al 200 %. La recarga retuvo el recibo, el POST se emitió una sola vez por acción y el foco volvió a la sugerencia recuperada, con anillo visible y toque libre. El diálogo preserva su apertura y foco con la barra inferior debajo. Sin errores de página ni solicitudes externas en R6. [Enfoque WebKit](../ux/propuestas/reunir-separar-fichas-629/webkit-200-enfoque-sugerencia-r6.png).
- Worker local con D1. 117 pruebas aprobadas en perfiles, Club, entrada aislada, copias y retención. Casos de época y sesión revocadas, alias #91 que entra entre lecturas, canje 4+4 con un solo regalo y 51 recibos con presupuesto de consulta acotado. La cotización previa y la iniciada durante la unión conservaron sus registros al separar. El respaldo diario recuperó la membresía y el recibo con sus identificadores intactos. El mensual sanea los campos personales. Los seis casos puros de atribución de sellos aprobaron.
- La revisión independiente de Worker cerró los hallazgos del grafo, el identificador sintético y la atribución. La revisión independiente de app verificó alcance de sesión, persistencia, acuse exacto y foco. Los recorridos de diseño y la nueva comprobación de sesión cerraron los hallazgos mayores. Cambios de producto y pruebas implementados por DeepSeek V4.1 Flash 1214 mediante OpenCode Go. Codex dirigió, verificó de forma independiente y registró decisiones.
- El ensayo de publicación aceptó la primera activación solo después del lector compatible en pausa del mismo SHA. El ensayo de rollback conservó un lector compatible después de la activación. Las 92 pruebas de publicación aprobaron. La fase de fichas preserva los flags p7 y las rutas existentes. La activación real y sus sondas quedan en #629.
- La propiedad de la ficha y la vinculación se verifican con el taller, UID, dispositivo vigente, época y revisión actuales. Antes de cambiar la membresía, el Worker revalida el grafo y los canjes en el lote atómico. El diario de la web guarda IDs, revisiones e intención mínima. La época restaurada o una nueva cuenta dejan el diario anterior fuera del alcance. Las pruebas de recuperación usan un taller de laboratorio.
- Las dependencias conservan los manifiestos y bloqueos publicados. Las señales de auditoría previas siguen documentadas en [E-640](E-640-activacion-taller-p7-v117.md). El filtro local de patrones sensibles y rutas privadas dio PASS. Sin ampliación de costos ni de servicios. La prueba física de iPhone quedó diferida por Ignacio.

## Verificación de publicación local

- Expo exportó el taller aislado con configuración ficticia y paquete `index-bf2701b6ea10176e99e1fe006df81bc7.js`. El control confirmó un paquete sin vitrina y el service worker precargó 17 archivos. Wrangler 4.145.0 leyó 37 recursos y terminó `--dry-run` sin publicar. La terminal avisó que `FORCE_COLOR` prevalece sobre `NO_COLOR`.
- Project OS comprobó OpenSpec, sincronización de espejos y deuda. El doctor dio 14 PASS, 0 FAIL, 2 WARN y 13 SKIP. Los avisos corresponden al árbol en edición y que el doctor no ejecuta sincronización de GitHub. La configuración del constructor y la matriz se conservan.
- El ensayo de operación comprueba `/health` 200 y `/api/v1/health` 401 con las marcas exactas de versión en la ruta privada. También comprueba la reversión compatible si falla una sonda o si no coinciden SHA, estado o revisión. Las comprobaciones reales de ambas fases quedan en #629.
- Ignacio delegó la publicación con los servicios vigentes. Las comprobaciones de membresía y reversión se hicieron con datos ficticios.

El control de archivo pasó 20/20 y la suite de revisión y archivo 45/45. OpenSpec incorporó cinco escenarios de producto y dos de publicación.
