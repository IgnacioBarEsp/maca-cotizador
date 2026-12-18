## Context

Más enumera Mi cuenta y Ayuda y recorrido sin destino conectado en la web v1.17, y el ícono de cuenta de la cabecera responde con el aviso de pendiente. Casi todo lo que esos destinos hacen ya existe: la cuenta en `DeviceScreen` y `useSession`, la entrada v1.17 en `ConnectedEntry117` y la ayuda en `HelpScreen`. Lo nuevo es el perfil propio (foto, nombre y «Sobre mí») y los temas de ayuda de v1.17. La variante visual es la del HTML v1.17 aprobado por Ignacio; el orquestador pasó su bloque de Mi cuenta y de Ayuda y recorrido el 18 de diciembre y se registra en la galería antes de programar.

## Goals / Non-Goals

Una florista abre Mi cuenta desde Más o desde la cabecera. Sin cuenta, entiende que lo suyo se queda en este teléfono y puede iniciar sesión o crear cuenta. Con cuenta, ve su retrato, nombre, rol, correo y «Sobre mí», edita su perfil, lee sus permisos si es colaboradora, cambia de cuenta, cierra sesión sabiendo qué queda apartado, cambia su contraseña o borra su cuenta. Abre Ayuda y recorrido, vuelve a ver un recorrido, lee los temas de ayuda con valores reales del taller y la versión instalada.

Fuera de alcance: Personas del taller y el estado `sin_acceso` en el servidor (#557), las preferencias del dispositivo (#548), las preguntas frecuentes con «Contactar a Ignacio» de P-24, la regla de contraseñas, los simuladores de la demo y crear cuentas reales.

## Decisions

### Mi cuenta sin sesión

| Pieza v1.17 | Lo que se reutiliza o se agrega | Regla |
| --- | --- | --- |
| h2 «Sin cuenta» y «Lo que hagas aquí se queda en este teléfono. Al iniciar sesión verás el taller compartido. Vuelve a entrar sin cuenta para recuperar lo tuyo.» | Texto de v1.17 | Solo con la entrada sin cuenta permitida (`entryPolicy117.allowGuest`). |
| Botón «Iniciar sesión» y enlace «Crear cuenta» | Formularios de la entrada v1.17 de #520 (`submitEntry117`, `api.link`, `api.register`) con «Olvidé mi contraseña» | Mismas reglas de #520: contraseña nueva de 8 o más y no común, «Una administradora del taller revisará tu solicitud.» y «Cuando te den acceso, inicia sesión.». |
| Lo hecho sin cuenta al entrar | Ventana de P-40 y P-43 (`LOCAL_COPY`) | «Llevarlo a mi cuenta» primero, «Seguir sin cuenta» y «Borrar de este teléfono y entrar» al final. Nada se borra sin esa elección. |
| Entrar con otra cuenta con trabajo sin enviar | Decisión de P-13 (`SWITCH_COPY`) | Ninguna salida borra; lo apartado solo lo envía o borra su cuenta dueña con su contraseña. |

### Mi cuenta con sesión

| Pieza v1.17 | Lo que se reutiliza o se agrega | Regla |
| --- | --- | --- |
| Retrato con la inicial o la foto, h2 con el nombre, small «Administradora» o «Colaboradora», correo y «Sobre mí» | `MyAccount` de la sesión más el perfil nuevo | El rol sale de `role`. Sin foto se muestra la inicial del nombre. Sin «Sobre mí» no se deja hueco. |
| Enlace «Editar perfil» y su hoja: «Elegir foto», «Quitar foto», «Nombre» (máximo 36), «Sobre mí (opcional)» (máximo 140) y «Guardar perfil» | Hoja de la casa y escritura nueva del perfil propio | La foto se recorta en el navegador a 240 × 240 JPEG y se rechaza si pasa de 30 KB después de comprimirla. Errores: «No se pudo abrir esa foto. Prueba otra.» y «Escribe un nombre distinto. Puedes añadir un apellido.» (nombre vacío o igual al de otra cuenta del taller). Al guardar, aviso «Perfil guardado». |
| Solo colaboradora: details «Mis permisos» | «Puedes cotizar, registrar clientes y consultar el taller.» y `limitsLine` | La administradora no lo ve. |
| Separador, «Cambiar de cuenta» y «Cerrar sesión» | Filas de P-21 B, `ConfirmSheet` y `api.signOut` | «¿Cerrar sesión?» con «Lo de la cuenta sigue guardado.» o «N cambios sin enviar quedan apartados en este teléfono hasta que vuelvas a entrar.». Así el conteo de apartados vive en la confirmación y «Guardado» no va en Mi cuenta. |
| «Cambiar contraseña» y «Borrar mi cuenta» (no están en v1.17) | Pantalla de P-25 B-R2 y hoja de P-21 con `api.deleteMyAccount` | Decisión del orquestador: se quedan después de «Cerrar sesión», con los textos autorizados, como diferencia justificada en `descartadas.md` (seguridad y derecho a borrar). Borrar pide la contraseña, dice qué se pierde y no se deshace; «Conservar mi cuenta» cierra. La última administradora no puede (`last_admin`). |
| Personas del taller | Destino de #557 | Una colaboradora que llega al destino de Personas ve Mi cuenta. |

Perfil en el servidor: la tabla `accounts` gana dos columnas que admiten vacío, `bio` (hasta 140 caracteres) y `photo` (JPEG de 240 × 240, hasta 30 KB), en una migración que solo agrega. Una escritura nueva del perfil propio cambia `name`, `bio` y `photo` solo de la cuenta que la envía; nunca recibe ni guarda datos de otra cuenta. El nombre se limita a 36 caracteres en esta pantalla (el servidor ya acepta hasta 60) y no puede repetir el de otra cuenta activa del taller. La foto y «Sobre mí» los ven la propia cuenta y las administradoras del taller. Se borran con la cuenta: con «Borrar mi cuenta», al olvidar una solicitud a los 30 días y al olvidar una cuenta `sin_acceso` a los 90 días.

Cuenta sin acceso (decisión del orquestador, 18 de diciembre): una cuenta en `sin_acceso` (#557) puede borrar su propia cuenta antes de los 90 días. El servidor de #557 acepta `deleteMyAccount` con contraseña para ese estado. Al entrar, esa cuenta ve un aviso de que ya no tiene acceso a este taller y de que una administradora puede devolvérselo, sin datos del taller, y «Borrar mi cuenta» con la misma hoja. Una solicitud pendiente ve «Cuando te den acceso, inicia sesión.» y ningún dato del taller.

Cambio de cuenta y salida: al cerrar sesión, cambiar o borrar la cuenta, la pantalla deja de mostrar datos de la cuenta anterior, foto incluida, en el mismo instante, como pide #520. Si el despliegue no permite entrar sin cuenta, cerrar sesión lleva a la entrada v1.17.

### Ayuda y recorrido

| Pieza v1.17 | Lo que se reutiliza o se agrega | Regla |
| --- | --- | --- |
| Sección «Volver a ver»: «Recorrer el taller» (Las cuatro pestañas, paso a paso), «Bienvenida» y «Cómo sale el precio» | `replayWelcome` para la bienvenida; dos ventanas nuevas para el recorrido y el precio (abajo) | Cada uno vuelve al punto de partida y no cambia datos del taller. |
| Ocho temas desplegables, el primero abierto: «Del ramo a la entrega», «Mi página», «Dónde está cada cosa», «Por qué cambia la pantalla», «Precios de referencia», «Lectura y controles», «Supuestos de operación» y «Primera visita y regreso» | Textos de v1.17 | En «Primera visita y regreso» se quita la mención a «Simular envío». En «Supuestos de operación» los valores (anticipo, anticipación, turnos, plazos) salen de las reglas reales del taller en `setting`, no de números fijos. Los textos completos se piden al orquestador al programar. |
| «Lo que guardas», el aviso de sin internet y «Revisar que todo guarde bien» | `HelpScreen` | Igual que hoy. |
| Solo sin cuenta: details «Pruebas sin cuenta» con «Vaciar el espacio sin cuenta» | Borrado del espacio local sin cuenta | Pide confirmar con el conteo de lo que se borra (patrón de P-40) porque no se deshace. Solo sin cuenta; nunca toca datos de una cuenta. |
| Botón «Empezar a cotizar» y enlace «Preferencias» al final | Navegación de v1.17 a Cotizar y destino de Preferencias (#548) | Mientras #548 no conecte Preferencias, el enlace abre el aviso de pendiente de hoy. |
| Versión | `app.json` | La línea «Versión X · Web» lee `expo.version` de `app.json` en lugar del texto fijo; `appVersion.test.ts` sigue comparando con `package.json`. Con #551 dice 0.6.3. |

### Volver a ver

**Bienvenida.** `replayWelcome` ya decide qué entrada se abre: en la web v1.17 (`entryPolicy117` con el taller de la entrada) `Root` muestra `ConnectedEntry117`, es decir `Entry117` y `Welcome117`, con «Volver al taller», que cierra con `finishWelcome` y la misma sesión; en la app nativa y fuera de v1.17 abre `FirstRunWelcome` con «Volver a la app». No se agrega otra bienvenida.

**Recorrer el taller.** Ventana modal nueva de 4 pasos sobre la barra de pestañas de `ConnectedQuote117`, en orden Cotizar, Agenda, Clientes y Más. Cada paso cambia a su pestaña sin desmontar las demás, así lo que se escribía en una pestaña no se pierde.

| Paso | Título | Texto v1.17 |
| --- | --- | --- |
| 1 | Cotizar | «Elige un ramo o empieza desde cero. En Más puedes añadir tus insumos.» |
| 2 | Agenda | «Busca por folio, encargo, fecha o cliente. Abre un pedido para cobrar o entregar.» |
| 3 | Clientes | «Busca por nombre o teléfono. Desde la ficha puedes cotizar.» |
| 4 | Más | «Abre Compras para ver qué falta en el taller. Aquí también encuentras Mi página y Ayuda.» |

Arriba, texto pequeño «Recorrido · N de 4»; luego el título y el texto. Botones: «Atrás» en todos salvo el primero, «Omitir» en todos salvo el último, y el principal «Siguiente · <pestaña siguiente>» o «Terminar» en el último. Al abrir, el foco va al título; el foco queda dentro de la ventana mientras está abierta. «Terminar», «Omitir» y Escape cierran y vuelven a Más con Ayuda y recorrido abierta y el foco en «Recorrer el taller»; como el paso 4 ya es Más, terminar no salta de pestaña.

El paso 3 de v1.17 termina en «y ver su jardín de Club Florece.». Mientras Club Florece (#566, SDD #567) no esté fusionado, esa frase se quita y se anota en `descartadas.md`; vuelve cuando Club conecte la ficha.

**Cómo sale el precio.** Ventana modal nueva con un ramo del catálogo del taller cuyo costo no tiene nada por revisar (ningún insumo con «Costo por revisar»). Muestra la foto del ramo, su nombre y «Costo $X». Debajo, cada precio de referencia guardado en las reglas del taller (`setting.factors`, no los que se editan en Reglas y precios) con su nombre, su monto y la línea «Ganas $Y» o, si el precio queda debajo del costo, «Pierdes $Y». El cálculo es el mismo de Cotizar: costo vigente por el multiplicador de cada precio.

- «Otro ramo» pasa al siguiente de los primeros cinco ramos del catálogo con costo revisado, en el orden del catálogo, y del quinto vuelve al primero. Con un solo ramo así no aparece.
- Si ningún ramo tiene costo revisado, la ventana dice «Revisa primero los insumos de tus ramos.» y no muestra montos.
- «Entendido» y Escape cierran y devuelven el foco a la fila que la abrió. Nada se guarda en el catálogo ni en las reglas.
- En Cotizar, la fila «Cómo sale el precio · Un ejemplo con tus ramos» abre la misma ventana y se muestra solo mientras no se haya cerrado con «Entendido» en este teléfono. La marca es propia de esta ventana, vive en el teléfono como la de bienvenida y es distinta de `tutorialPrecios` de P-39: cerrar con «Entendido» desde la fila o desde Ayuda la pone; cerrar con Escape no.
- Sin cuenta funciona igual con el catálogo de este teléfono. Una sesión revocada cierra la ventana sin mostrar montos.

Se descartan, con nota en `descartadas.md`: la fila «Probar avisos y errores · Sin cambiar datos del taller» (simulador de la demo, como «Probar movimientos y sonidos»), los temas «Para probar un error» y «Alcance de la demo», y las simulaciones de «Pruebas sin cuenta».

Autoridad: la web solo oculta. Entrar, crear cuenta, editar el perfil, borrar la cuenta y la regla de la última administradora los decide el servidor de cuentas; una sesión revocada durante cualquier acción no muestra nada de la cuenta y conserva lo escrito en el formulario.

## Risks / Trade-offs

Contenido de otra cuenta a la vista tras salir o cambiar: se prueba que el destino, foto incluida, se vacía al cambiar `session.author` y con la sesión revocada. Foto pesada o ajena: tope de 30 KB y 240 × 240 en el servidor, escritura solo sobre la propia cuenta y prueba de que otra cuenta no puede cambiarla. Datos personales nuevos: «Sobre mí» y la foto se borran con la cuenta y en los olvidos de 30 y 90 días, y solo los ven la cuenta y las administradoras. Pérdida de lo hecho sin cuenta o de lo no enviado: se reutilizan P-13, P-40 y P-43 y «Vaciar el espacio sin cuenta» confirma con conteo. Taller sin administradora: lo impide `last_admin`. Supuestos de operación que no coinciden con el taller: se leen de `setting`. Versión distinta de la instalada: la línea lee `app.json`.

## Migration Plan

Una migración que solo agrega `bio` y `photo` a `accounts`, sin tocar filas. El resto usa las mismas cuentas, sesión y almacenamiento local. Reversión: volver a mostrar el aviso de pendiente en las filas Mi cuenta y Ayuda y recorrido y en el ícono de la cabecera, y dejar de leer y escribir las columnas nuevas; quedan vacías o se borran con la cuenta. Las cuentas siguen gestionándose desde la entrada v1.17 de #520.
