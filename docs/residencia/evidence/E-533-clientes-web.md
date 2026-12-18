# Clientes y cotizaciones · #533

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/533) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Agenda y pedido](E-531-agenda-pedidos-web.md).

## Elección previa

Ignacio eligió exclusivamente el diseño v1.17. Las referencias en el HTML son `clients`, `clientList`, `profile`, `clientForm`, `phoneMatches` y la elección de persona al cotizar. La variante de #531 presenta el botón Clientes pero todavía no lo conecta. La versión previa a v1.17 ya conserva fichas e identifica a cada persona por una clave. No se mezclan historiales por coincidencia de nombre ni se crean personas nuevas con los datos de una reserva antigua.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-105. Directorio, perfil, formulario y elección de cliente del HTML v1.17 en la web del taller. |
| Huecos | Nombre e iniciales como ancla, búsqueda al inicio y datos de contacto en la ficha. |
| Alcance | Alta y edición con guardado explícito. La selección se hace sobre la cotización abierta, conservando las flores elegidas. |
| Símbolo | Texto y foco visible en controles. Informar con quién coincide el teléfono antes de crear. |
| Familia | Papel, tinta, Caslon y Jakarta del HTML. Controles de 48 px y prueba con pantalla estrecha. |

La prueba usa personas inventadas. No se abre un chat externo ni se envían mensajes.

## Aplicación y revisión

DeepSeek V4.1 Flash 1214 mediante OpenCode Go implementó producto y pruebas. Codex dirigió, revisó y verificó. En el editor, elegir y tocar una fila lleva dos acciones. «Ver historial» abre la ficha sin perder las flores. Al volver, la selección anterior se conserva salvo cambio explícito. Desde Clientes se puede empezar otro ramo eligiendo modelo o «Desde cero».

La ficha usa los datos de la sesión del taller. El vínculo opcional en la cotización se guarda por identificador. La reserva lo conserva y el comprobante sigue excluyendo datos privados. La lectura antigua omite las cotizaciones con dos opciones. El primer recorrido de Edge llegó hasta el pedido, pero no mostró su cotización. Ahora la ficha consulta también el lector de v1.17 y filtra por el identificador exacto.

La revisión independiente encontró una posible carrera en D1. La escritura comprueba otra vez que la persona exista y siga activa, sin fusión, anonimización ni baja. El ensayo de D1 cubre un vínculo desconocido, alta válida, omisión accidental al editar y desvinculación explícita. En la primera prueba se confundió la revisión del editor, que se reinicia al abrir, con la revisión persistente. Se contrastan el contenido guardado, la revisión de base de datos y la reconstrucción de ambas opciones.

Se corrigieron también el canal al elegir cliente, la fecha truncada, el nombre en la lista y la búsqueda, la identificación de homónimos por teléfono y canal, la apertura del selector del modelo y la acción Contactar. Esta última reproduce la simulación del HTML sin salir al exterior. Ver [diferencias y pendientes](../descartadas.md).

## Verificación

Con datos inventados y almacenamiento local cifrado, en la aplicación exportada. En `product/app`, ejecutar `node scripts/test-workshop-quote-117.mjs` con `MACA_BOOKING_TEST=1` y `MACA_CLIENT_TEST=1` y las rutas al paquete de prueba y al control.

1. La búsqueda por nombre y por teléfono recupera la ficha editada.
2. Un segundo registro con el mismo teléfono queda bloqueado.
3. Al reabrir el ramo se mantiene la persona elegida.
4. El comprobante excluye el nombre de la ficha y sus notas internas.

En la segunda revisión se halló que al crear una ficha dentro de la selección podía quedarse el canal previo. Se transmite el canal elegido junto con el identificador al resolver el alta. El recorrido comprueba WhatsApp en una ficha existente y Teléfono al crear otra desde el mismo ramo. Al seleccionar de nuevo la primera ficha se conserva el historial correcto.

## Alcance de la evidencia

- Revisión independiente de código y diseño sin bloqueantes ni mayores abiertos. A 360 × 800 con fuente raíz al 200 % la barra fija de guardado podía cubrir Notas. Se eliminó la superposición y se verificó el foco visible. El ensayo comprueba el ancho de página y controles visibles de al menos 48 px de altura en el formulario, lista y ficha. WebKit emula el navegador móvil, no el equipo físico.
- El canal Teléfono se añade al dominio y a la lectura de la app anterior. Para revertir la pantalla, desactivar la variante web conservando los lectores actuales. No desplegar un lector antiguo que rechace ese canal después de usarlo. No hace falta reescribir fichas ni eliminar registros.
- Tipos de aplicación, servidor y dominio correctos. Aplicación 2278 pruebas y 63 de scripts. Dominio 551 y Worker D1 346. Los scripts del servidor en Windows registran 124 PASS, 7 FAIL y 1 SKIP en firma y publicación de Android por las herramientas de Bash y keytool. Se comprueban por separado en Linux. El aviso de workerd se produce al simular una interrupción. WebKit ignora el atributo de ventana interactive-widget. El aviso de color de la terminal en Expo no afecta al paquete exportado.
- Evidencia local en `contraste-1214-20261217`. Registros `533-server-v4.log`, `533-shared-v3.log`, `533-v5-app.log`, `533-ts-v8.log`, `533-e2e-control.log` y capturas sintéticas. En `533-shots-zoom7` se ve Notas con el foco sin superposición. Se conservan el control anterior y los registros con resultado negativo. Sin altas ni contactos externos, sin despliegue a producción.

PASS del recorrido de Clientes, elaboración de una cotización, reserva, cobro y entrega en Edge de escritorio a 1366 × 850 y WebKit móvil a 390 × 844. PASS adicional del recorrido en WebKit con la comprobación ampliada a 360 × 800. Ver `533-e2e-edge8.log`, `533-e2e-webkit8.log`, `533-e2e-zoom8.log` y las tres carpetas correspondientes `533-shots-edge8`, `533-shots-webkit8` y `533-shots-zoom8`. El control en Edge sin selección de cliente conserva el recorrido sin vínculo.
