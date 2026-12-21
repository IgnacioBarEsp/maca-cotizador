## ADDED Requirements

### Requirement: Tokens exactos del kit v1.18 en capa lista

La base web SHALL declarar los tokens exactos de día y noche del kit privado saneado como valores nuevos nombrados, incluidas las duraciones de 120, 180, 220, 260, 400 y 800 ms, las curvas, los radios y las familias tipográficas que el kit define. `themeStyle117.ts` SHALL añadir solo una capa CSS lista con esos nombres y SHALL conservar sin cambios los valores vigentes de `theme.ts` y del sistema base. Ninguna ruta actual SHALL cambiar de píxel ni de interacción por esta capa.

#### Scenario: Se revisan los tokens nuevos

- **WHEN** se inspeccionan los tokens nuevos de día y noche y sus duraciones
- **THEN** coinciden exactamente con los valores del kit privado saneado
- **AND** los valores vigentes de tema y sistema base permanecen iguales

#### Scenario: Se abre una ruta actual

- **WHEN** una persona usa cualquier ruta ya existente de la Web
- **THEN** no hay cambio de píxel ni de interacción atribuible a esta fase
- **AND** la capa de tokens queda lista para llamadas futuras sin aplicarse a esas rutas

### Requirement: Sonido y vibración web independientes con preferencias guardadas

El servicio web SHALL reutilizar `sounds.ts`, `sound-cues.ts`, `haptics.ts` y las preferencias web existentes, conservando los contratos de sus callers actuales. Sonido y vibración SHALL tener interruptores independientes, ambos apagados por defecto en Web, y SHALL respetar las elecciones guardadas, incluidos los nombres anteriores `audio`, `sounds` y `vibration`.

#### Scenario: No hay preferencias guardadas

- **WHEN** el almacén no tiene preferencias guardadas
- **THEN** el sonido y la vibración del kit permanecen apagados por defecto

#### Scenario: Solo se enciende uno de los interruptores

- **WHEN** una elección guardada enciende solo el sonido o solo la vibración
- **THEN** solo responde el canal encendido y el otro permanece en silencio o sin vibración

#### Scenario: Se usan los callers existentes

- **WHEN** un caller actual invoca `playSound`, `paymentCue`, `selectionTick` o `successHaptic`
- **THEN** conserva su contrato y comportamiento previos

### Requirement: Movimiento reducido según sistema y almacén actual

El servicio web SHALL considerar movimiento reducido cuando el sistema pida `prefers-reduced-motion: reduce` o cuando el almacén actual de preferencias guarde `motion: 'reducido'`, incluido el alias anterior `reduceMotion`. Con movimiento reducido SHALL conservarse las señales estáticas y limitarse los efectos sin ocultar información.

#### Scenario: El sistema pide movimiento reducido

- **WHEN** el sistema informa `prefers-reduced-motion: reduce`
- **THEN** el servicio lo trata como movimiento reducido aunque la preferencia guardada no lo pida

#### Scenario: La preferencia guardada pide movimiento reducido

- **WHEN** el almacén actual guarda `motion: 'reducido'` o el alias `reduceMotion` activo
- **THEN** el servicio lo trata como movimiento reducido aunque el sistema no lo pida

#### Scenario: No hay movimiento reducido

- **WHEN** ni el sistema ni el almacén piden movimiento reducido
- **THEN** el servicio informa movimiento normal

### Requirement: Fanfarria del kit y hápticos por evento sin duplicados

El servicio web SHALL generar la fanfarria de victoria del kit con Web Audio puro, sin adjuntar archivos de media. Los hápticos SHALL usar los patrones exactos por evento: selección `[8]`, paso `[12]`, éxito `[16, 70, 28]` y error `[34, 46, 34]`. Si faltan las API o el contexto o la vibración rechazan, el servicio SHALL quedar en silencio sin lanzar error. Un disparo SHALL producir una sola señal de cada efecto, sin duplicados.

#### Scenario: Se dispara la victoria

- **WHEN** se invoca la fanfarria de victoria con sonido encendido o forzado
- **THEN** se sintetiza una sola fanfarria con Web Audio y sin media adjunta

#### Scenario: Se dispara un evento háptico

- **WHEN** se dispara selección, paso, éxito o error con vibración encendida
- **THEN** se envía una sola vez el patrón exacto correspondiente a ese evento

#### Scenario: Falta la API o hay rechazo

- **WHEN** no existe `AudioContext` ni `navigator.vibrate`, o el contexto o la vibración rechazan
- **THEN** la llamada no lanza error y no deja efectos duplicados

#### Scenario: Se repite un disparo dentro de la ventana del toque

- **WHEN** el lápiz del kit recibe dos disparos dentro de `--t-tap`
- **THEN** solo suena una vez y no se duplica el efecto

### Requirement: Alcance acotado de la fase 1

La fase 1 SHALL limitarse a tokens y servicio base web. NO SHALL portar panel, envolturas DOM, iframes, flags de URL ni lógica de simulación, y NO SHALL tocar producción, backend, datos, nativo, presets en uso, vistas ni perfiles salvo los artefactos pertinentes.

#### Scenario: Se revisa el diff de la fase

- **WHEN** se revisan los cambios de la fase 1
- **THEN** solo contienen tokens, capa lista, servicio de feedback reutilizado, prueba dirigida y artefactos SDD pertinentes
- **AND** no aparece panel, DOM envuelto, iframe, flag de URL, simulación ni cambios fuera de alcance

## MODIFIED Requirements

### Requirement: Escritorio, medidas y temas v1.18

La Web v1.18 SHALL usar barra superior única de escritorio desde 851 px. Clientes SHALL mostrar lista y ficha lado a lado desde 1100 px; a 1024 px SHALL componerse dentro del ancho como composición, no como nuevo breakpoint de navegación. El efecto visual SHALL ser el mismo en escritorio. La rejilla de espaciado SHALL usar 8 pasos exactos de 4, 8, 12, 16, 20, 24, 32 y 40 px (`--s1` a `--s8`); la escala tipográfica SHALL usar 9 pasos exactos de 32, 28, 22, 20, 17, 16, 15, 13 y 12 px (`--fs-title` a `--fs-cap`). Los radios efectivos del kit v1.18 SHALL ser control 10, botón 14, tarjeta/superficie 18 y hoja 24 px; los 4 px pertenecen a la rejilla y el radio de control de 4 px es legado v1.17, no un radio del kit v1.18. Los temas SHALL ser Día y Noche, y los mínimos accesibles de 08 SHALL preservarse.

#### Scenario: Se abre la web en escritorio

- **WHEN** la web se muestra desde 851 px de ancho
- **THEN** usa la composición de escritorio con barra superior única y el mismo efecto visual que en móvil
- **AND** conserva margen, objetivo táctil de 48 px, contraste y texto al 200 % sin cortes

#### Scenario: Se abre Clientes desde 1100 px

- **WHEN** Clientes se muestra desde 1100 px de ancho
- **THEN** la lista y la ficha se ven lado a lado

#### Scenario: Clientes se compone a 1024 px

- **WHEN** Clientes se muestra a 1024 px
- **THEN** la pantalla se compone dentro del ancho sin desbordamiento horizontal
- **AND** 1024 px no actúa como nuevo breakpoint de navegación

#### Scenario: Se cambia de tema

- **WHEN** la florista usa Día o Noche
- **THEN** cada rol mantiene su contraste medido en el tema correspondiente

#### Scenario: Se revisan medidas y tipografía

- **WHEN** se revisa la composición de una pantalla web v1.18
- **THEN** el espaciado usa los 8 pasos exactos de 4 a 40 px y la escala tipográfica tiene los 9 pasos exactos de 32 a 12 px
- **AND** los radios efectivos del kit son 10/14/18/24 px
- **AND** los 4 px se tratan como rejilla y el radio de control de 4 px como legado v1.17, no como radio del kit v1.18
