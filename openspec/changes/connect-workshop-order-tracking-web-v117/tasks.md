# Tareas

- [ ] 1.1 Registrar en la galería la variante web de la sección «Seguimiento de pedidos» y de la página de consulta del HTML v1.17, con las diferencias anotadas en `descartadas.md`, y resolver las preguntas abiertas de design.md.
- [ ] 2.1 Agregar `trackNew117` a `setting` y `track117`, `trackCode117` y `trackSince117` a `order` en el diccionario; los dos últimos solo del servidor. Pruebas de permisos por rol y de que el dispositivo no fija el código.
- [ ] 2.2 Generar el código en el servidor al encender y uno nuevo al volver a encender; rechazar como foto una llave de referencia. Pruebas de revisión obsoleta y de dos sesiones que encienden a la vez.
- [ ] 2.3 Agregar la ruta pública por folio y código con lista blanca, respuesta única, límite por IP y por folio, `no-store` y caducidad. Pruebas de cada caso que no abre y de que la respuesta no trae datos personales ni dinero.
- [ ] 2.4 Agregar la sección a Ajustes del taller (#557): activar en nuevos, buscar un folio anterior, activar, ver seguimiento, elegir foto y abrir la consulta; y «Copiar enlace» en el pedido con su aviso.
- [ ] 2.5 Agregar la página pública «¿Cómo va tu ramo?»: código desde `#acceso=`, campo de folio, «Buscando tu pedido…», etapas de v1.17, fecha y turno sin hora, foto, el 404 único y el error de red de v1.17.
- [ ] 3.1 Probar una versión anterior de la app contra pedidos con `track117` y la sesión revocada al encender.
- [ ] 3.2 Verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con datos ficticios.
- [ ] 4.1 Revisar código y diseño de forma independiente, con modelo de amenazas de la ruta pública, y documentar la reversión.
