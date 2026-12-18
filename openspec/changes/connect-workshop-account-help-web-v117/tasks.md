# Tareas

- [ ] 1.1 Registrar en la galería la variante web de Mi cuenta y de Ayuda y recorrido del HTML v1.17 y pedir al orquestador los textos completos de los ocho temas de ayuda.
- [ ] 2.1 Conectar la fila Mi cuenta de Más y el ícono de la cabecera con el destino de cuenta en `ConnectedQuote117`, con la pregunta de salir del catálogo en edición. Pruebas de los dos accesos.
- [ ] 2.2 Sin cuenta: «Sin cuenta», Iniciar sesión, Crear cuenta y recuperar contraseña con `useSession` y `submitEntry117`, y la ventana de P-40 y P-43. Pruebas de solicitud pendiente, de lo hecho sin cuenta y de la decisión de P-13.
- [ ] 2.3 Con cuenta: retrato, nombre, rol, correo, «Sobre mí», «Mis permisos» de colaboradora, Cambiar de cuenta, Cerrar sesión con el conteo de apartados, Cambiar contraseña y Borrar mi cuenta. Pruebas de la contraseña y de la última administradora.
- [ ] 2.4 Perfil: migración que agrega `bio` y `photo` a `accounts`, escritura del perfil propio con nombre de hasta 36 sin repetir, «Sobre mí» de hasta 140 y foto 240 × 240 JPEG de hasta 30 KB, y borrado con la cuenta y en los olvidos de 30 y 90 días. Pruebas de contrato, de otra cuenta rechazada y de foto inválida.
- [ ] 2.5 Mostrar el aviso de solicitud pendiente y de `sin_acceso` sin datos del taller, con «Borrar mi cuenta» para `sin_acceso` según el servidor de #557, y conectar Personas para colaboradoras. Pruebas con cuentas ficticias.
- [ ] 2.6 Ayuda y recorrido: «Volver a ver» con los tres recorridos, los ocho temas con «Supuestos de operación» leído de `setting`, «Pruebas sin cuenta» con «Vaciar el espacio sin cuenta» y su confirmación, «Empezar a cotizar», «Preferencias» y la versión de `app.json`; ampliar `appVersion.test.ts`.
- [ ] 2.7 «Recorrer el taller»: ventana modal de 4 pasos con los textos de v1.17 (sin la frase de Club Florece mientras #566 no esté), cambio de pestaña en cada paso sin desmontar las demás, foco al título, Escape y vuelta a Ayuda y recorrido. Pruebas de botones por paso, de Escape y de lo escrito en otra pestaña.
- [ ] 2.8 «Cómo sale el precio»: ventana con un ramo del catálogo sin costo por revisar, «Costo $X», precios de referencia guardados con «Ganas $Y» o «Pierdes $Y», «Otro ramo» entre los primeros cinco, el aviso sin costo revisado, y la fila de Cotizar con su marca propia. Pruebas con catálogos ficticios de 0, 1 y 6 ramos revisados y un precio debajo del costo.
- [ ] 3.1 Probar que al cerrar sesión, cambiar o borrar la cuenta y con la sesión revocada no queda nada de la cuenta anterior a la vista, foto incluida.
- [ ] 3.2 Verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con cuentas y datos ficticios.
- [ ] 4.1 Revisar código y diseño de forma independiente y documentar la reversión.
