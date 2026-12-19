# Tareas

- [x] 1.1 Registrar en la galería la variante web de la Papelera, la hoja «Mover a la papelera» y el aviso con Deshacer del HTML v1.17.
- [x] 2.1 Agregar `binnedAt117` opcional a `client`, `model` y `material` en el diccionario y en el servidor: solo una administradora lo quita, salvo Deshacer de quien lo puso sobre esa misma revisión. Pruebas de cada rol y de revisión obsoleta.
- [x] 2.2 Agregar la transición de `order` desde `cancelado` a su estado anterior según `stateHistory`, solo para administradoras y sin `anonymizedAt`. Pruebas con pagos, reembolso, crédito y datos ya retirados.
- [x] 2.3 Sacar los registros con `binnedAt117` de las listas activas y los selectores, y rechazar en el servidor un pedido o cotización nuevos con un cliente en la papelera. Pruebas de que las referencias históricas siguen.
- [x] 2.4 Conectar Más con la Papelera: filtros, búsqueda por nombre o folio, vacíos, recuperar con aviso de duplicado y texto para colaboradoras.
- [x] 2.5 Cambiar el borrado de clientes, ramos e insumos por la hoja «Mover a la papelera» y el aviso con Deshacer.
- [ ] 3.1 Probar una versión anterior de la app contra registros en la papelera y la sesión revocada al recuperar.
- [ ] 3.2 Verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con datos ficticios.
- [ ] 4.1 Revisar código y diseño de forma independiente y documentar la reversión.
