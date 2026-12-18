# Tareas

- [x] 1.0 Anotar en `descartadas.md` «en el taller» contra «en este teléfono» y «sellos» contra «d'tallitos», aprobados por el orquestador el 18 de diciembre. Evidencia: sección «#566 · Club Florece» de `docs/residencia/descartadas.md`.
- [ ] 1.1 Registrar en la galería la variante web del renglón «Club Florece» y de «Arreglo sorpresa» del HTML v1.17.
- [ ] 1.2 Actualizar F-10 Clientas en `10-flujos.md` y `registry.ts` con el canje web y su «Deshacer».
- [ ] 2.1 App que tolera la entidad `redemption`: el motor de sync la acepta y la ignora sin romper la ficha. Prueba de compatibilidad con una versión sin la entidad.
- [ ] 2.2 Worker: migración de D1 que solo agrega `redemption`, entidad protegida con el permiso de pedidos. Pruebas de rol y de sesión revocada.
  - Lógica lista (sin cablear): `checkRedemptionCreate` y `checkRedemptionUndo` en `product/shared/src/domain/club-redemption117.ts`, lectura de D1 en `product/server/src/club.ts`, pruebas en `product/shared/test/club-redemption117.test.ts` y `product/server/test/club.test.ts`. Cablearlas en `sync.ts` y la migración: parches P1 a P4 de [hot-patch.md](hot-patch.md).
- [ ] 2.3 Worker: `create` de `order` con el canje adjunto en una transacción: ids, conteo del jardín con `clubCard`, `id_in_use` con el registro guardado, regalo a $0 para recoger y día permitido. Pruebas de cada rechazo y de dos sesiones que canjean la misma tarjeta.
- [ ] 2.4 Worker: deshacer como `update` del canje con la cancelación del regalo adjunta y `baseRevision` de los dos; rechazo con regalo entregado, tarjeta posterior o revisión cambiada. Prueba de entregar y deshacer a la vez.
- [x] 2.5 Regla compartida del día para recoger, igual a `giftDate()` de v1.17: lunes a sábado, dos días, sin descansos, días sin envío ni días de alta demanda de #547, con las tres semanas de #199 mientras #547 no exista. El servidor la repite. Pruebas con fechas fijas y la hora del taller. Evidencia: `product/shared/src/domain/club-gift-day117.ts` con `product/shared/test/club-gift-day117.test.ts` (15 pruebas); el servidor la repite en `checkRedemptionCreate` (`bad_pickup_date`) con el calendario que lee `readGiftCalendar` de `product/server/src/club.ts` (`product/server/test/club.test.ts`). CI de PR #576 en verde sobre 4e0fd90. Las fechas fuertes de #547 entran como argumento cuando existan.
- [ ] 2.6 App: escribir el canje y el regalo, adoptar `id_in_use` con `resolveRedemptionRace`, subir la meta del teléfono una vez y borrarla tras la confirmación (3.3.1). La hoja nativa lee la entidad y deja de decir «solo en este teléfono».
- [ ] 2.7 Web: renglón «Club Florece» en la ficha y pantalla «Arreglo sorpresa» con el jardín, «Elige la entrega», avisos, confirmar, deshacer y el vacío «Ya no hay un jardín completo disponible.» con «Abrir la ficha».
- [ ] 3.1 Verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con datos ficticios, incluido canjear sin red en dos navegadores.
- [ ] 3.2 Marcar como hechas las tareas 3.3 y 3.3.1 de `redeem-club-florece-once` con esta evidencia.
- [ ] 4.1 Revisar código y diseño de forma independiente y documentar la reversión.
