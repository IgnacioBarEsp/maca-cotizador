# E-628 · Activación de Pedidos v1.17

[#628](https://github.com/IgnacioBarEsp/maca-cotizador/issues/628) · D-063 · [Plataforma](E-094-plataforma-web.md) · [Editar entrega](E-622-editar-entrega-web.md) · [Seguimiento](E-560-seguimiento-web-v117.md) · [Mostrador](E-624-venta-mostrador-v117.md).

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Recorridos v1.17 de Plataforma P-128, Editar entrega P-127, Mostrador P-129 y Seguimiento P-116, registrados en la galería. |
| Huecos y ubicación | Agenda conserva su acceso. Captura y edición mantienen los formularios de entrega. Mostrador parte del ⋮. Seguimiento se abre desde el pedido o Ajustes. |
| Alcance | La fase inicial deja las escrituras en pausa. La fase activa habilita los controles en su lugar aprobado sin crear una pantalla de publicación. |
| Símbolo | Los controles tienen los rótulos del v1.17 y el resultado se anuncia tras el acuse. |
| Familia | Mismas vistas, hojas y estados de los expedientes de cada recorrido. Los dos paquetes se comprueban con la misma sesión ficticia. |

## Compatibilidad y corte

El transporte p6 rechaza push y pull del cliente p5 antes de aplicar operaciones o devolver registros. Un cliente actualizado puede reenviar una operación válida de precios p5 con su identificador original. El servidor reconoce un reintento sin duplicar escrituras. Presentaciones continúa activa durante la preparación de Pedidos.

La preparación publica el lector p6 con las escrituras de pedidos pausadas. La activación exige la revisión, el ID de Worker y el SHA fuente exactos del lector ya publicado. Las entradas antiguas de corte de Presentaciones se rechazan antes de exportar o migrar con el flujo p6. El seguimiento público mantiene el límite de consultas existente.

La sonda pública exige 200 y «ok» en /health. La sonda de /api/v1/health exige 401 sin sesión y comprueba los marcadores de versión y estado del Worker nuevo. También se comprueban el paquete JavaScript de la raíz y la respuesta de /api/v1/account. Si la primera activación falla, se vuelve al lector p6 pausado ya verificado. Un despliegue habitual del mismo contrato puede volver al escritor p6 activo anterior verificado.

## Evidencia previa a integrar el corte

Pasaron 114 pruebas de publicación con Bash y respuestas de Worker ficticias. Incluyen los dos endpoints de salud, estados invertidos, marcadores solo en la ruta equivocada, versión anterior, SHA distinto o duplicado y rollback. Pasaron tipado de Worker y 20 pruebas focales de salud, negociación p6 y Presentaciones. La revisión identificó y corrigió las guardas de versión y la ubicación de la sonda de compatibilidad.

El candidato combinado de los cuatro lectores pasó tipado, 105 pruebas focales de Worker y 52 de app. Se exportaron ambos paquetes p6, en pausa y activo. Las publicaciones reales y sus sondas se registrarán en el issue. El iPhone físico permanece diferido.
