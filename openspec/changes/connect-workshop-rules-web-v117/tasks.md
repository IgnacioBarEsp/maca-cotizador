# Tareas

- [x] 1.1 Registrar en la galería la variante web de Reglas y precios del HTML v1.17 y resolver la pregunta abierta del texto de retiro.
- [x] 2.1 Leer y validar los campos de `setting` para la pantalla: días desde horas, hora límite, turnos y zonas como texto y porcentaje sobre el costo desde el multiplicador. Pruebas de cada borde.
- [x] 2.2 Convertir cada fila de turnos y zonas, con su id, en operaciones de `delivery.ts` por `saveDeliveryOps` sin cambiar horas, días ni costos existentes. Pruebas de renombrar, agregar y quitar un turno con pedidos, sin partir por comas y con etiquetas repetidas permitidas.
- [x] 2.3 Conectar Más con la pantalla, el ejemplo con un ramo del taller, el botón de prueba, Descartar cambios y Guardar reglas con la revisión leída.
- [x] 2.4 Pedir confirmación al bajar el plazo de retiro, diciendo de cuánto a cuánto. Pruebas en `rules117.test.ts`: bajarlo pide confirmación y subirlo no.
- [x] 3.1 Probar revisión obsoleta entre dos sesiones, sesión revocada y una cotización enviada que conserva su precio. Pruebas en `rulesStore117.test.ts`.
- [x] 3.2 Verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con datos ficticios.
- [x] 4.1 Revisar código y diseño de forma independiente y documentar la reversión.

[Pruebas, hallazgos y reversión](../../../../docs/residencia/evidence/E-549-reglas-precios-web.md).
