# E-654 — Personas, Cuenta, Entrada, PIN y Ayuda v1.18

P-134 elegido por Ignacio. Pruebas con datos ficticios en Edge. No se versionan las capturas.

- Personas permite aprobar, quitar y devolver acceso. Una colaboradora no puede administrar y una decisión simultánea se recarga sin volver a enviar permisos.
- Mi cuenta recupera el origen y el foco. Conserva el borrador cuando el guardado falla y muestra trabajo pendiente antes de cerrar sesión.
- Entrada mantiene el acceso, el alta, la recuperación y la invitada en caminos separados. En el cambio de cuenta se preserva el trabajo apartado.
- PIN conserva intentos y espera, permite teclado y borra el PIN solo después de cerrar la sesión correctamente.
- Ayuda muestra diez temas, conserva el foco al volver y permite repetir el diagnóstico de guardado si falla.
- En Noche efectiva desde Preferencias se comprobaron el fondo y texto del kit a 360, 390 y 1280 px con el navegador en Claro.
- En esos anchos se comprobó reflujo al 200 %, selectores accesibles, foco y teclado.

El Worker sigue aplicando los permisos, la protección de la última administradora y la revocación. Las 68 pruebas dirigidas cubrieron cuentas, migraciones preexistentes, perfil, sesión y pertenencia a taller. Los 37 pasos de cambio de cuenta en Edge verificaron trabajo pendiente y restitución. El diff carece de cambios al Worker, al dominio y a sus dependencias.

## Corte con el canon integrado

Se corrigieron el margen horizontal de 20 px en Personas, Cuenta y Ayuda, el estilo de «Cómo sumar a alguien» y la descripción de la vista previa local. Edge repitió los seis casos de Día y Noche después del ajuste. Se volvió a ejecutar el recorrido de cambio de cuenta en la versión previa. Pasaron los 37 pasos de trabajo pendiente, decisión, vuelta y recuperación. La reversión consiste en restaurar la interfaz previa y conserva el mismo contrato y almacén. [Revisión independiente](https://github.com/IgnacioBarEsp/maca-cotizador/issues/654#issuecomment-7934871649).
