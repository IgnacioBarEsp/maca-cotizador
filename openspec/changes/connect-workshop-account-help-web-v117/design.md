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

Perfil en el servidor: la tabla `accounts` gana dos columnas que admiten vacío, `bio` (hasta 140 caracteres) y `photo` (JPEG de 240 × 240, hasta 30 KB), en la migración 0007, que solo agrega columnas con `ALTER TABLE` sobre la 0006 de #557 (`accounts` con sus 10 columnas y `sin_acceso` en `status`) y no recrea la tabla. Una escritura nueva del perfil propio cambia `name`, `bio` y `photo` solo de la cuenta que la envía; nunca recibe ni guarda datos de otra cuenta. El nombre se limita a 36 caracteres en esta pantalla (el servidor ya acepta hasta 60) y no puede repetir el de otra cuenta activa del taller. La foto y «Sobre mí» los ven la propia cuenta y las administradoras del taller. Se borran con la cuenta: con «Borrar mi cuenta», al quitar a una persona (bio y photo se borran en el acto; la fila queda en `sin_acceso` hasta 90 días, como en #557), al olvidar una solicitud a los 30 días y al olvidar una cuenta `sin_acceso` a los 90 días con el `SIN_ACCESO_TTL_MS` de #557, que no se duplica.

Cuenta sin acceso (decisión del orquestador, 18 de diciembre): una cuenta en `sin_acceso` (#557) puede borrar su propia cuenta antes de los 90 días. El servidor de #557 acepta `deleteMyAccount` con contraseña para ese estado. Al entrar, esa cuenta ve un aviso de que ya no tiene acceso a este taller y de que una administradora puede devolvérselo, sin datos del taller, y «Borrar mi cuenta» con la misma hoja de confirmación en `SinAcceso117.web.tsx` si este teléfono guarda el correo y el uid de una vinculación anterior; una cuenta que nunca vinculó (sin correo ni uid guardados) solo ve «Cerrar sesión». Una solicitud pendiente ve «Cuando te den acceso, inicia sesión.» y ningún dato del taller.

Cambio de cuenta y salida: al cerrar sesión, cambiar o borrar la cuenta, la pantalla deja de mostrar datos de la cuenta anterior, foto incluida, en el mismo instante, como pide #520. Si el despliegue no permite entrar sin cuenta, cerrar sesión lleva a la entrada v1.17.

### Ayuda y recorrido

| Pieza v1.17 | Lo que se reutiliza o se agrega | Regla |
| --- | --- | --- |
| Sección «Volver a ver»: «Recorrer el taller» (Las cuatro pestañas, paso a paso), «Bienvenida» y «Cómo sale el precio» | `replayWelcome` para la bienvenida; los recorridos de P-39 para el precio; un recorrido de las cuatro pestañas | Cada uno vuelve al punto de partida con su «Volver» y no cambia datos del taller. |
| Ocho temas desplegables, el primero abierto: «Del ramo a la entrega», «Mi página», «Dónde está cada cosa», «Por qué cambia la pantalla», «Precios de referencia», «Lectura y controles», «Supuestos de operación» y «Primera visita y regreso» | Textos de v1.17 | En «Primera visita y regreso» se quita la mención a «Simular envío». En «Supuestos de operación» los valores (anticipo, anticipación, turnos, plazos) salen de las reglas reales del taller en `setting`, no de números fijos. Los textos completos se piden al orquestador al programar. |
| «Lo que guardas», el aviso de sin internet y «Revisar que todo guarde bien» | `HelpScreen` | Igual que hoy. |
| Solo sin cuenta: details «Pruebas sin cuenta» con «Vaciar el espacio sin cuenta» | Borrado del espacio local sin cuenta | Pide confirmar con el conteo de lo que se borra (patrón de P-40) porque no se deshace. Solo sin cuenta; nunca toca datos de una cuenta. |
| Botón «Empezar a cotizar» y enlace «Preferencias» al final | Navegación de v1.17 a Cotizar y destino de Preferencias (#548) | Mientras #548 no conecte Preferencias, el enlace abre el aviso de pendiente de hoy. |
| Versión | `app.json` | La línea «Versión X · Web» lee `expo.version` de `app.json` en lugar del texto fijo; `appVersion.test.ts` sigue comparando con `package.json`. Con #551 dice 0.6.3. |

Se descartan, con nota en `descartadas.md`: la fila «Probar avisos y errores · Sin cambiar datos del taller» (simulador de la demo, como «Probar movimientos y sonidos»), los temas «Para probar un error» y «Alcance de la demo», y las simulaciones de «Pruebas sin cuenta».

Autoridad: la web solo oculta. Entrar, crear cuenta, editar el perfil, borrar la cuenta y la regla de la última administradora los decide el servidor de cuentas; una sesión revocada durante cualquier acción no muestra nada de la cuenta y conserva lo escrito en el formulario.

## Risks / Trade-offs

Contenido de otra cuenta a la vista tras salir o cambiar: se prueba que el destino, foto incluida, se vacía al cambiar `session.author` y con la sesión revocada. Foto pesada o ajena: tope de 30 KB y 240 × 240 en el servidor, escritura solo sobre la propia cuenta y prueba de que otra cuenta no puede cambiarla. Datos personales nuevos: «Sobre mí» y la foto se borran con la cuenta, al quitar a una persona en el acto (aunque la fila `sin_acceso` quede 90 días como en #557) y en los olvidos de 30 y 90 días, y solo los ven la cuenta y las administradoras. Pérdida de lo hecho sin cuenta o de lo no enviado: se reutilizan P-13, P-40 y P-43 y «Vaciar el espacio sin cuenta» confirma con conteo. Taller sin administradora: lo impide `last_admin`. Supuestos de operación que no coinciden con el taller: se leen de `setting`. Versión distinta de la instalada: la línea lee `app.json`.

## Migration Plan

Una migración 0007 que solo agrega `bio` y `photo` a `accounts` con `ALTER TABLE`, sobre la 0006 de #557 (10 columnas, sin recrear la tabla) y sin tocar filas. El resto usa las mismas cuentas, sesión y almacenamiento local. Reversión: volver a mostrar el aviso de pendiente en las filas Mi cuenta y Ayuda y recorrido y en el ícono de la cabecera, y dejar de leer y escribir las columnas nuevas; quedan vacías o se borran con la cuenta y al quitar a una persona. Las cuentas siguen gestionándose desde la entrada v1.17 de #520.
