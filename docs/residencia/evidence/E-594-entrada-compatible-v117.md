# E-594 · Recuperar la entrada web v1.17

[#594](https://github.com/IgnacioBarEsp/maca-cotizador/issues/594) · P-86/P-87 · F-13 · D-053/D-054.

| Revisión visual | Resultado |
|---|---|
| Elegido por Ignacio | Formularios de Bienvenida v1.17 P-86 y entrada conectada P-87. |
| Huecos y ubicación | El aviso de versión ocupa la nota. Actualizar ocupa la acción primaria y conserva el área de 56 px. |
| Alcance del patrón | La restricción mantiene a la cuenta en su entrada. La versión, la contraseña y la revocación tienen la salida que corresponde. |
| Símbolo y significado | Actualizar nombra la acción. La espera usa el estado ocupado del control; si falla, presenta un aviso y permite reintentar. |
| Familia visual | Mismos componentes y paleta de Bienvenida. Actualizar usa el foco de la acción principal. |

El borrador #595 mostraba la restricción de versión sin acción de recuperación. El cambio habilita Actualizar sin abrir la edición ni exponer el taller mientras la versión sigue bloqueada.

## Evidencia de compatibilidad

| Motor a 360 × 800 | Aviso | Taller recuperado |
|---|---|---|
| Edge PC | [Actualizar](../ux/propuestas/entrada-compatible-594/edge-update.png) | [Inicio](../ux/propuestas/entrada-compatible-594/edge-workshop.png) |
| WebKit móvil | [Actualizar](../ux/propuestas/entrada-compatible-594/webkit-update.png) | [Inicio](../ux/propuestas/entrada-compatible-594/webkit-workshop.png) |

La compilación 4 recibe 426 y permanece en Bienvenida. Actualizar recarga el mismo origen y ejecuta un bundle distinto. El transporte 5 recibe 200, abre el taller y conserva el almacenamiento local sin pedir la contraseña otra vez. Durante la espera no hay push. Se usa un taller ficticio con mensajes de red controlados. La variante con service worker ya activo queda verificada con unitarios. iPhone físico diferido.

La revisión independiente de código cerró con cero Blockers y Majors. Revisó autenticación antes del 426, sondeo de revocación con lectura acotada, conservación de pendientes y revalidación de identidad antes de recargar. Los unitarios comprueban que el documento con el mismo bundle permite reintentar y que los fallos de red no borran los pendientes. D-053 conserva la purga de un dispositivo revocado y D-054 conserva los apartados de otra cuenta ante revocación de cuenta.

El usuario conserva el mismo taller al reingresar. Las pruebas de dominio cubren reingreso, cambios de cuenta, expiración y revocación. El retroceso anterior al corte #615 conserva el transporte 4. A partir del corte, se usa un lector 5 compatible según E-615.

## Estados de acceso y recuperación

| Estado | Edge | WebKit |
|---|---|---|
| Contraseña requerida | [Edge](../ux/propuestas/entrada-compatible-594/edge-clave.png) | [WebKit](../ux/propuestas/entrada-compatible-594/webkit-clave.png) |
| Dispositivo revocado | [Edge](../ux/propuestas/entrada-compatible-594/edge-dispositivo.png) | [WebKit](../ux/propuestas/entrada-compatible-594/webkit-dispositivo.png) |
| Cuenta revocada | [Edge](../ux/propuestas/entrada-compatible-594/edge-cuenta.png) | [WebKit](../ux/propuestas/entrada-compatible-594/webkit-cuenta.png) |

Reingresar con la misma cuenta después de un 401 conserva el mismo almacenamiento y restaura el taller. La ausencia de credencial se verificó en la prueba unitaria de entrada. Revocar el dispositivo vuelve a Bienvenida para reingresar. Una cuenta retirada ve «Sin acceso» y puede cerrar sesión. En ambas revocaciones el taller queda cerrado y no se envían cambios. Los dos recorridos de navegador pasaron en Edge y WebKit con datos ficticios.

App 22 unitarios específicos y tipado. Shared 50 pruebas de cola, revisiones y revocación, más tipado. Worker D1 76 pruebas de cuentas, sincronización y respaldo. La revisión de archivos cambiados no detectó firmas de credenciales y los manifests y lockfiles siguen iguales.

La frontera es la sesión del taller. Un cambio de identidad invalida un intento de recarga en curso. Un 426 permite un sondeo autenticado de lectura para reconocer la revocación, sin aplicar los datos de ese sondeo. El mecanismo existente purga lo que corresponde a la revocación. El rollback antes de #615 usa el protocolo anterior con los mismos datos.

A 360 × 800 se duplicaron las fuentes e interlineados efectivos de Actualizar y su aviso. La acción conserva al menos 56 px de alto, sin rebose horizontal, con foco verificable en ambos motores. [Edge al 200 %](../ux/propuestas/entrada-compatible-594/edge-update-200.png) · [WebKit al 200 %](../ux/propuestas/entrada-compatible-594/webkit-update-200.png).
