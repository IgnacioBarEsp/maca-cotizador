# E-562 · Mi cuenta y Ayuda y recorrido

[#562](https://github.com/IgnacioBarEsp/maca-cotizador/issues/562) · F-13b · P-25, P-86/P-87 y P-126.

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Pantallas Cuenta y Ayuda y recorrido del HTML v1.17 · P-126. |
| Huecos y ubicación | Más y el ícono de cuenta de cabecera abren Mi cuenta. La edición se realiza en su hoja. Más, Preferencias y la cuenta dan acceso a Ayuda donde corresponda. |
| Alcance | Los permisos propios acompañan a la cuenta, y los textos de ayuda están junto a los recorridos. La versión viene de la app instalada. |
| Símbolo | Las acciones se leen por su nombre. Cerrar sesión explica el trabajo pendiente. Borrar mi cuenta exige contraseña y confirmación. |
| Familia | Misma cabecera, jerarquía, ancho y hojas del HTML. Los enlaces de los ocho temas siguen el orden del prototipo. |

Se usan los textos de la pantalla Ayuda y recorrido de v1.17. Los ejemplos de simulación ya retirados de la app se registran en descartadas.md. Los supuestos de anticipo, anticipación y retención se leen de Reglas y Ajustes.

La versión 0.6.3 y el acceso aislado se publicaron en [PR #552](https://github.com/IgnacioBarEsp/maca-cotizador/pull/552) y [despliegue 50626317010](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50626317010). La revisión de este cambio usa la base de protocolo 5 publicada en [50669225977](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50669225977).

La entrada del taller sigue exigiendo cuenta según #594. El vaciado de un espacio de invitada pertenece al prototipo y no aparece en la web del taller. La entrada conserva las decisiones P-40/P-43 para datos legados de este navegador.

## Verificación integrada

Edge y WebKit en un taller ficticio, a 360 × 800 y al 200 %, verificaron acceso desde Más y cabecera, retorno del foco, permisos de colaboradora, edición de perfil y cancelación de las confirmaciones. La hoja modal conserva el borrador aunque se toque la agenda detrás. Ayuda abre desde Más y Preferencias. «Recorrer el taller» y «Cómo sale el precio» abren los recorridos reales. Tras volver de Bienvenida, Ayuda conserva el regreso a Preferencias.

Los campos de la hoja contrastan con el relleno 7,55:1 en Día y 5,41:1 en Noche. La revisión final de diseño cerró con cero Blockers y Majors y un Minor de forma, el margen interior de 17 px y los radios de campo y botón. El teclado y Guardar se mantienen disponibles al 200 %. [Cuenta en Edge](../ux/propuestas/cuenta-562/edge-cuenta-100.png) · [Hoja al 200 %](../ux/propuestas/cuenta-562/edge-perfil-modal-day-200.png) · [Ayuda en WebKit](../ux/propuestas/cuenta-562/webkit-ayuda-200.png) · [Hoja Noche en WebKit](../ux/propuestas/cuenta-562/webkit-perfil-modal-night-200.png).

Worker 68 pruebas sobre perfil, permisos, revocación, respaldo y migración. Una base 0006 conserva lectura y rechaza escrituras de perfil hasta migrar. La cuenta y el dispositivo vigentes se comprueban al guardar. Quitar o devolver acceso no repone el perfil anterior. El respaldo diario cifrado permite recuperar foto y bio. El mensual anonimizado elimina los dos campos. El montaje de prueba y el almacenamiento por UID y taller conservan la vía de borrado de una cuenta previamente vinculada.
