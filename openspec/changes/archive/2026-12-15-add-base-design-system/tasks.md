## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 400`: PASS 13 · FAIL 0 (14 dic), tras enriquecer #400 y sumarlo al Project.
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la fija la especificación de Fable, que manda por decisión de Ignacio. P-45 en `docs/residencia/ux/11-galeria.md`, con las variantes que Fable eligió (serif A · 400, aviso A · tinta, esqueleto B · pulso); el veredicto reescrito fijó píldoras, indicador y vacío.

## 2. Sistema base

- [x] 2.1 `tokens.ts`, `variants.ts`, `SystemProvider.tsx` y `motion.ts`: Día y Noche, tipografía con Libre Caslon Text (400/700) y Plus Jakarta Sans (400–700), radios, espacios, alturas y movimiento con «Reducir movimiento».
- [x] 2.2 Componentes con prueba: botón, pie de acción, campo, buscador, hoja, confirmación, aviso de 5 s, vacío, esqueleto, píldoras de estado y dinero, indicador de guardado.
- [x] 2.3 `lucide-react-native` 1.91.0, versión exacta; gorhom y sonner descartados (proposal.md, «Librerías»).
- [x] 2.4 Vitrina: `Vitrina.tsx`, `vitrinaGate.ts` y `App.tsx`. La exportación web sin bandera no contiene la vitrina (0 archivos con su texto) y con `EXPO_PUBLIC_VITRINA=1` sí (1), ambas con `--clear`.
- [x] 2.5 `flows/registry.ts` y `10-flujos.md`: tres acciones declaradas (60 en total).

## 3. Evidencia

- [x] 3.1 Vitest app 1406/1406 (`src/ui/system` 86) y shared 328/328; `tsc --noEmit` de app y shared sin errores.
- [x] 3.2 Edge a 360 × 800 con `scripts/capturar-vitrina.mjs`: 72 tomas (17 secciones × Día y Noche × 100 % y 200 %, y 4 con la hoja abierta), `-completa` a 360 de ancho, 0 palabras partidas y 0 cajas fuera de la pantalla; 2 valores recortados con «…» dentro del campo al 200 %, anotados en `capturas.md`. Antes de corregir, las tomas hallaron 6 roturas: botón que cortaba el importe, pie que partía «$1,040.00», «MXN» fuera del campo, importe héroe, fila de pedido y fila de agenda al 200 %.
- [x] 3.3 `npm run project-os:check`.
- [x] 3.4 Fable eligió serif A · 400, aviso A · tinta y esqueleto B · pulso (`VEREDICTO-LOTES-1-2.md` §2); las otras variantes se quitaron.
- [x] 3.5 Sus 8 correcciones aplicadas, con prueba cada una; buscador e indicador al 200 % y fondo de Noche corregidos; vitrina ampliada con barra de navegación, íconos, chips, segmentos, fila de lista, botón de ícono, flotante, selector − y + e importe grande.
- [x] 3.6 Revisión de Astra (`REVISION-ASTRA-401-402.md`, #401: 5 Major, 6 Minor, 1 Pregunta) atendida:
  - Major 1, montaje nativo: `worklets.test.ts` compila cada `.tsx` del sistema con la configuración real de Babel para Android y falla si un worklet captura una función JS común; reprodujo `pressScale` y `veilDuration` antes del arreglo y pasa después. `expo export --platform android --clear` compila a bytecode Hermes (7.6 MB). SKIP: arranque en un teléfono o emulador (esta PC no tiene SDK de Android ni adb).
  - Major 2: un solo bloqueo (`useConfirmLock`) apaga «Cancelar», ×, velo, atrás y arrastre mientras borra; Edge: tras los cuatro intentos la hoja sigue abierta y se cierra sola al terminar.
  - Major 3: pie y barra reservan su alto medido (`useReserveToastSpace`) y el aviso flota 8 px encima; Edge: sin solaparse con «Cobrar» al 100 % y al 200 %.
  - Major 4 y Minor 5: `createSingleFlight` sin React; dos toques antes del repintado escriben una vez, se libera al cumplirse y al fallar, sin rechazo sin atender. La prueba falla si se quita el bloqueo (mutación comprobada).
  - Major 5: Edge al 200 %: lupa de 20 px, texto de 222 px y × de 48 que termina en x=339.
  - Minor 6: `scripts/check-no-vitrina.mjs` revisa el paquete en `export:web:local`; falla con la vitrina sin `EXPO_PUBLIC_VITRINA=1` (comprobado con un paquete de QA real).
  - Minor 8: el indicador parte en renglones (194 × 48, dentro de 360). Minor 9: el detector revisa toda la página y zonas táctiles de 48; hojas abiertas al 200 %. Minor 10: la vitrina hereda «Reducir movimiento» si no hay `reducido`; tomas de la hoja a 30, 150 y 1350 ms en ambos modos. Minor 11: Cancelado en pizarra.
  - Pregunta 12: se conserva el 38 % de la especificación (ver P-45).
- [x] 3.7 Fable R2 (`VEREDICTO-LOTES-1-2.md`): acepta el lote 2, Cancelado en pizarra y el deshabilitado al 38 %; sus cuatro ajustes:
  - Agenda: clienta y modalidad separadas; si no caben, la modalidad se quita entera y la clienta se corta la última (Edge: «Destinataria ficticia» con «Sin anticipo» queda en 63 px con «…», modalidad quitada).
  - Aviso: sin límite de líneas ni «…»; se escribe para dos renglones (`TOAST_MAX_CHARS` 44). Edge: los tres avisos en 2 renglones o menos.
  - Barra: Cotizar, Pedidos, Clientas, Catálogo y Ajustes; la etiqueta no crece (tope 1×, como la barra de iOS): 8.8 px entre etiquetas también al 200 %.
  - Indicador: lista cerrada `SAVE_TEXTS` («Guardado»; «Por guardar · N solo aquí», también al reintentar; «Sin conexión · N solo aquí»; «[Sin conexión · ]N por resolver»; «Comprobando…»; «Solo en este teléfono»); la vitrina muestra esos y ninguno más. Sin red y sin nada pendiente dice «Guardado». `saveStatus.ts` (lote 1) sin tocar.
  - 200 % real: Edge mide ×2.00 (13 → 26 px y 16 → 32 px); los topes escritos (título, importe héroe, barra) son a propósito.
  - Enter repetido: prueba unitaria (12 pulsaciones, una escritura) y Edge (seis Enter → «Pagos anotados: 1»; al terminar, otro → 2).
- [x] 3.8 Segunda revisión de Astra (`REVISION-ASTRA-R2.md`, corte de las 00:02 del 15 dic) y comprobaciones de Fable (lote 7, R2), cada una con su prueba y su medida en Edge:
  - F: la confirmación que salió bien no repite el borrado hasta abrirse otra vez (`holdOnSuccess`); con `open` falso queda bloqueada. Edge: clics en y=706 desde los 4,008 ms → 1 borrado.
  - G: la hoja no pasa de su espacio, el contenido se desplaza y el pie va al contenido si pasa del 45 % (`footerScrolls`). Edge 360 × 400 al 200 % con el campo enfocado: el botón entero en y=252–388.
  - H: `createKeyGate`: Edge convierte cada keydown repetido en click; mientras la tecla está abajo solo cuenta la primera. Edge: tecla mantenida → 1 en la acción síncrona y en la asíncrona.
  - I, en el orden de Fable (VEREDICTO R2 y decisión sobre «Ramo Atardecer»): la fila tiene dos renglones; primero se quita la modalidad; si aun así no cabe la primera palabra de la clienta (`agendaNeedsWrap`), la persona baja a un tercer renglón con su modalidad («Recoge en tienda · Destinataria ficticia», `AgendaPersonLine`), y el segundo queda con las píldoras. Si ese renglón no alcanza para los dos, la modalidad vuelve a ceder (`agendaModeFits`, 110 %); el nombre solo se corta con «…» al final si no cabe ni en el renglón entero. Desde 115 % se apila. Edge de 100 a 200 % en pasos de 10 (y 145): primera palabra entera; al 100 % dos renglones, y tres solo en la fila que lo necesita.
  - J (decisión de Fable): sin red y sin pendientes dice «Sin conexión» a secas, con la nube tachada y sin palomita, y su detalle «Todo lo anterior ya está en la cuenta…»; al primer cambio, «Sin conexión · 1 solo aquí». La palomita es solo de «Guardado» y ningún molde acepta «0». Indicador, vitrina, especificación y prueba.
  - M: el doble de `Text` muestra `numberOfLines`; la prueba falla si vuelve el límite (mutación comprobada); Edge mide el aviso largo al 100 % y al 200 % sin recorte.
  - Minor 9: el detector marca cajas de 0 con texto y texto truncado (la clienta, anotada). Minor 10: Reanimated ya no salta el fundido; Edge mide 26 cuadros intermedios con la preferencia del sistema y con la de la URL.
  - Fable: `textRules.test.ts` (tope bajo 2 solo en la barra y en el importe héroe, que sin tope mediría 326 de 320 px; sin `wordBreak`); Tab no sale de la hoja (`keepTabInside`, velo fuera del orden de Tab), Edge: 16 Tab y Shift+Tab, 0 fuera.
- [x] 3.9 Tercera revisión (Reemplazo Astra, `REVISION-R3.md`, sobre `9e9b8025`), cada punto con su prueba:
  - F: una promesa cumplida con `null` o `false` es un fallo (`actionSucceeded`; así falla `api.change`) y libera la hoja; el bloqueo de la confirmación es `createConfirmLock`, sin React. Prueba con `null`, `false` y rechazo.
  - G: el pie decide con su alto sin el margen inferior (`footerDecisionHeight`) y con histéresis 45 % / 40 % (`nextFooterInside`); con el espacio que cambia se decide otra vez. Prueba con el caso de la sonda (161 dentro, 195 fuera, inset 34, espacio 400): sin alternar.
  - X: el botón junta bloqueo y tecla en `createButtonPress`, la fila de agenda y la hoja aceptan medidas iniciales, y el doble muestra si el botón escucha la tecla. Las ocho alteraciones de la revisión, más `null` como éxito y el margen dentro de la decisión, hacen fallar las pruebas unitarias (12 de 12).
- [x] 3.10 Revisión adversarial: QA PR (`REVISION-R4.md`, sobre `33ec6573`) con 0 Blocker y 0 Major, CI 12/12. Su Minor visible Z, atendido: un borrado que falla dice debajo del botón «No se pudo borrar. Revisa la conexión e inténtalo otra vez.» en terracota y anunciado, y la línea se quita al reintentar (`createConfirmLock` con `onFailed`, `DELETE_FAILED`); prueba unitaria y Edge al 100 % y al 200 % (`confirmacion-fallo-dia`). X y V quedan para el lote 3.
