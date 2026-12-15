# P-53, tarea 3.6: los botones de contorno, por papel

Decisión de Fable por delegación de Ignacio (15 dic, noche; ESPECIFICACION §2.7). Datos de fixture (D-031), Edge,
360 × 800, Día al 100 %, con `scripts/capturar-aspecto.mjs`. Las 13 tomas que el script no alcanza son las mismas que
ya fallaban antes de este cambio (editor y «Apartar» del lote 4, que el script todavía no conoce).

[Hoja con todas](hoja.png).

| Pantalla | Botón | Papel | Captura |
|---|---|---|---|
| Catálogo sin cuenta | Entrar con mi cuenta | lleno | [20](20-vacio-catalogo-ramos.png) |
| Turnos | Guardar turno, Agregar turno, Igualar | lleno (apagado tonal sin días) | [423](423-ajustes-turnos-martes.png), [428](428-ajustes-turnos-agregar.png), [427](427-ajustes-turnos-copiar.png) |
| Zonas | Guardar zona | lleno, «Quitar zona» en texto rojo | [429](429-ajustes-zonas-norte.png) |
| Fechas especiales | Guardar fecha | lleno | [259](259-flujo-f14-2-agregar-fecha.png) |
| Cuenta | Entrar con mi cuenta, Crear cuenta y pedir acceso | lleno (apagado tonal con campos vacíos) | [115](115-acceso-cuenta-iniciar-sesion.png), [116](116-acceso-cuenta-crear-formulario.png) |
| Cargar desde Excel | Revisar la lista, Cargar… | lleno, uno por estado | [246](246-flujo-f11-2-cargar-excel.png) |
| Máxima seguridad | Activar | lleno | [418](418-ajustes-preferencias-maxima-seguridad.png) |
| Clienta nueva | Guardar clienta | lleno | [41](41-hoja-agregar-clienta.png) |
| Detalle del pedido | Anotar pago | secundario con raya, junto al lleno del pie | [06](06-pedidos-detalle.png), [06 a × 2](06-pedidos-detalle-200.png) |
| Entrega | Confirmar entrega | lleno (apagado tonal) | [236](236-flujo-f09-2-marcar-entregado.png) |
| Personas del taller | Aprobar a … | lleno con una sola solicitud; con más, secundario | [411](411-ajustes-cuenta-personas-del-taller-3.png) |
| Ficha del ramo | Cotizar a partir de este ramo | lleno | [251](251-flujo-f11b-1-ficha-ramo.png) |
| Precios y descuentos | Guardar precios | lleno | [419](419-ajustes-precios-fila-69.png) |
| Venta en tienda | Registrar venta pagada y entregada | lleno | [227](227-flujo-f06b-2-venta.png) |

Sin captura en esta ronda: «Volver a leer» del aviso (secundario con raya), «Cobrar ahora» (lleno), «Guardar y cotizar»
con cambios en la ficha del ramo (lleno, junto a «Guardar ramo» en texto), «Listo» de la temporada (lleno) y «Entrar» de un
trabajo guardado de otra cuenta (secundario si el formulario de la cuenta está a la vista). Noche no aplica: estas pantallas
siguen en el kit anterior, solo en Día, hasta su lote. × 2 solo del detalle del pedido, la pantalla con dos acciones juntas
que el script mide; Personas y las hojas con «Quitar» quedan para la ronda de cada pantalla.

Fuera de esta tarea: el lleno del pie del pedido («Marcar entregado») sigue con la forma del kit anterior (`primary`); pasa
al lleno B3 con su pantalla.
