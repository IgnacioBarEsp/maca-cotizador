# Tareas

- [x] 1.1 Registrar en la galería la variante web de Mi cuenta y de Ayuda y recorrido del HTML v1.17 y pedir al orquestador los textos completos de los ocho temas de ayuda.
- [x] 2.1 Conectar la fila Mi cuenta de Más y el ícono de la cabecera con el destino de cuenta en `ConnectedQuote117`, con la pregunta de salir del catálogo en edición. Pruebas de los dos accesos.
- [x] 2.2 Entrada v1.17: Iniciar sesión, Crear cuenta y recuperar contraseña con `useSession` y `submitEntry117`. Conservar P-40 y P-43 para datos locales anteriores y P-13 al cambiar de cuenta. Verificar solicitud pendiente y que la entrada del taller exige cuenta.
- [x] 2.3 Con cuenta: retrato, nombre, rol, correo, «Sobre mí», «Mis permisos» de colaboradora, Cambiar de cuenta, Cerrar sesión con el conteo de apartados, Cambiar contraseña y Borrar mi cuenta. Pruebas de la contraseña y de la última administradora.
- [x] 2.4 Perfil: migración que agrega `bio` y `photo` a `accounts`, escritura del perfil propio con nombre de hasta 36 sin repetir, «Sobre mí» de hasta 140 y foto 240 × 240 JPEG de hasta 30 KB, y borrado con la cuenta y en los olvidos de 30 y 90 días. Pruebas de contrato, de otra cuenta rechazada y de foto inválida.
- [x] 2.5 Mostrar el aviso de solicitud pendiente y de `sin_acceso` sin datos del taller, con «Borrar mi cuenta» para `sin_acceso` según el servidor de #557, y conectar Personas para colaboradoras. Pruebas con cuentas ficticias.
- [x] 2.6 Ayuda y recorrido: «Volver a ver» con los tres recorridos, los temas con «Supuestos de operación» leído de `setting`, «Empezar a cotizar», «Preferencias» y la versión de `app.json`. La entrada de producción conserva el requisito de cuenta.
- [x] 3.1 Probar que al cerrar sesión, cambiar o borrar la cuenta y con la sesión revocada no queda nada de la cuenta anterior a la vista, foto incluida.
- [x] 3.2 Verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con cuentas y datos ficticios.
- [x] 4.1 Revisar código y diseño de forma independiente y documentar la reversión.
