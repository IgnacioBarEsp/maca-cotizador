# Preferencias y PIN · #548

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/548) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ramos y detalles](E-545-ramos-detalles-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-113. Preferencias web v1.17: réplica del HTML v1.17, elegida por Ignacio (v1.17 único diseño). |
| Huecos | Preferencias abre desde Más y vuelve a Más; la ayuda avisa que aún no está disponible. |
| Alcance | Apariencia, sonido, vibración, movimiento reducido, texto grande y bloqueo con PIN viven solo en este dispositivo. |
| Símbolo | Se conservan los iconos de volver y ayuda del HTML v1.17, con su nombre accesible. |
| Familia | Se respeta el vocabulario visual de Preferencias y el PIN del HTML aprobado. |

F-21. Referencias del HTML `preferences`, `pin`, `pinDialog` y `pinScreen`. Preferencias se guarda en la clave local compartida y comparte los valores por defecto de `DEFAULT_PREFERENCES` para sonido, vibración y movimiento. El PIN local usa su propia clave `maca-device-pin-v1` con sal y prueba PBKDF2-SHA256. «Olvidé mi PIN» es la salida segura.

## Resultado

- Preferencias abre desde Más › Preferencias y vuelve a Más; «Ayuda y recorrido» avisa que aún no está disponible.
- La apariencia Día, Noche y Como en este dispositivo se aplica a toda la web v1.17 al momento mediante las clases `night`, `still` y `amplio` en `html`, escucha el cambio del sistema cuando se elige Como en este dispositivo, inyecta `themeStyle117` una sola vez y se recupera al recargar.
- Sonidos, vibración, movimiento reducido y texto grande se guardan en este dispositivo. En la web los sonidos usan los archivos de `assets/sounds` con `HTMLAudioElement` (carga perezosa, volumen bajo, sin bloquear) y la vibración usa `navigator.vibrate` si existe. «Probar entrega» reproduce el sonido y la vibración de entrega si están activados y no tiene animación propia; se oculta si el navegador no tiene audio.
- El PIN se pide al abrir y tras 15 minutos sin actividad (cuenta pointerdown, keydown, wheel, touchstart y scroll en captura), avisa que los datos locales no están cifrados y no bloquea sin PIN. Es un `<dialog>` modal con `showModal()`: queda en la capa superior sobre otros diálogos, enfoca el teclado del PIN, no se cierra con Escape y captura las teclas. Tras 5 intentos incorrectos espera 30 s, duplicando la espera en cada tanda hasta 15 min, guardada en `localStorage` (`maca-device-pin-lockout-v1`).
- «Bloquear ahora» cubre el taller con el PIN sin desmontar la pantalla abierta ni perder borradores.
- «Olvidé mi PIN» es un `<dialog>` modal que cierra con Escape o Cancelar y dice que los cambios sin enviar quedan guardados en este dispositivo para cuando vuelva a entrar. Espera a `signOut`; solo quita el PIN y desbloquea si el cierre de sesión terminó bien. Si falla, sigue bloqueado y muestra un aviso. Al cerrar sesión, los cambios sin enviar quedan apartados en este dispositivo y los datos del taller no se borran.
- El candado de Root («Máxima seguridad», 5 minutos, clave al abrir) corre también en la web. El PIN registra actividad cuando AppLock acaba de desbloquear y no se muestra mientras AppLock está activo, de modo que no se piden dos desbloqueos seguidos.
- Las preferencias se guardan solo en este dispositivo, no se sincronizan ni cambian datos del taller.
- Los diálogos de PIN son `<dialog>` modales. «Crear PIN local» también es `<dialog>` modal: enfoca el primer campo, atrapa el foco y lo devuelve al interruptor al cerrar.
- El foco alinea en las pantallas 117 `#155eef` en Día y `#c8dfee` en Noche; el bloqueo y la espera son un bloqueo de comodidad sobre datos locales sin cifrar que puede saltarse con devtools.

## Pruebas

- `npx tsc --noEmit` en `product/shared` y `product/app`: PASS tras fusionar main con #547.
- `npx vitest run`: app PASS con 197 archivos y 2486 pruebas, shared PASS con 603. Tras el arreglo del foco, `src/ui`, `src/shell` y `src/flows` pasan con 117 archivos y 1515 pruebas.
- Pruebas puras de preferencias (una fuente para valores por defecto, clases globales, tema inyectado una vez), PIN local, regla de inactividad de 15 minutos, espera tras 5 intentos con duplicación y tope, «Olvidé mi PIN» condicionado a que `signOut` termine, y devolución del foco al quitar `inert` aunque la limpieza llegue en orden adverso (`pinLockWeb.test.ts`).
- El contrato de flujos registra `Preferences117`, `PinLock117` y F-21, con las marcas `data-workshop-screen` en ambas raíces.

## Recorrido web

`product/app/scripts/test-workshop-quote-117.mjs` corre con `MACA_PREFS_TEST=1` sobre el paquete de laboratorio 548-web-5, con datos ficticios. El recorrido:

- abre Más › Preferencias;
- enciende Noche y comprueba que el título y el texto fino contrastan al menos 4,5:1 con su fondo;
- enciende texto grande y reducir movimiento;
- crea un PIN de prueba, adelanta 10 minutos, pulsa una tecla y adelanta 14 más sin bloqueo (la actividad reinicia la cuenta), y al minuto 15 sin actividad bloquea con `page.clock`; el bloqueo aparece y deja el taller inerte;
- a los 14 minutos no bloquea y a los 15 sí; comprueba que Escape y Atrás (close watcher) no lo cierran y que el foco sigue dentro del diálogo con el shell inerte;
- rechaza un PIN equivocado y acepta el correcto; el foco vuelve al interruptor del PIN y se mantiene tras 2 frames;
- recarga y vuelve a pedir el PIN; al desbloquear, el foco no queda en body y está dentro de la pantalla activa;
- recorre la apariencia y cada interruptor con Tab, con foco visible, y comprueba que Espacio conmuta un interruptor (el interruptor nativo no usa Enter);
- al final quita el PIN y restaura el reloj falso sin retroceder.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS, recorrido completo (paquete 548-web-6, vuelta 4). |
| WebKit 390 × 844 | PASS, recorrido completo: foco devuelto tras desbloquear y tras recargar, Atrás real, 14 min sin bloqueo y 15 con bloqueo. |
| WebKit con texto al 200 % | Preferencias PASS en todas las corridas. Fuera de Preferencias, una corrida falló en Compras al deshacer una compra; es la carrera de guardados de #574 (PR #582), que también aparece sin la sección de Preferencias. |

Las capturas (`*-prefs`, `*-prefs-night`, `*-prefs-large` y `*-prefs-pin-lock`) quedan en la carpeta de laboratorio, fuera del repositorio.

## Recuperación

Ocultar la pantalla web de Preferencias en Más y volver a los valores por defecto; al ocultar Preferencias también se quita el PIN local (o se desactiva) para no dejar un bloqueo sin forma de gestionarlo. El PIN local se quita desde Preferencias con confirmación o con «Olvidé mi PIN», que cierra la sesión sin borrar los datos del taller y solo tras un cierre correcto. Los datos del taller no se modifican. Ver [límites](../descartadas.md).
