## Context

Más enumera Mi cuenta y Ayuda y recorrido sin destino conectado en la web v1.17, y el ícono de cuenta de la cabecera responde con el aviso de pendiente. Todo lo que esos destinos hacen ya existe: la cuenta en `DeviceScreen` y `useSession`, la entrada v1.17 en `ConnectedEntry117` y la ayuda en `HelpScreen`. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar. El HTML v1.17 no está en el repositorio, así que este diseño usa los textos ya autorizados de la casa y deja abierta la pregunta de los textos propios de v1.17.

## Goals / Non-Goals

Una florista abre Mi cuenta desde Más o desde la cabecera, entra o pide su cuenta si llegó sin cuenta, y con cuenta ve quién está dentro, qué puede cambiar, cómo va lo guardado, y puede cambiar su contraseña, cambiar de cuenta, cerrar sesión o borrar su cuenta sabiendo qué pasa con lo de este navegador. Abre Ayuda y recorrido, vuelve a ver la bienvenida, revisa que todo guarde bien y lee la versión instalada.

Fuera de alcance: Personas del taller y el estado `sin_acceso` en el servidor (#557), las preferencias del dispositivo (#548), las preguntas frecuentes con «Contactar a Ignacio» de P-24, cambiar el servidor de cuentas, el protocolo o la regla de contraseñas, y crear cuentas reales.

## Decisions

Correspondencia de cada pieza de v1.17 con lo que ya existe:

| Pieza v1.17 | Lo que se reutiliza | Regla |
| --- | --- | --- |
| Fila «Mi cuenta» de Más y el ícono de cuenta de la cabecera | `moreRows117` (subtítulo con el nombre de la cuenta) y `WorkshopHeader117` | Los dos abren el mismo destino. Con la edición del catálogo abierta, se pregunta antes de salir como hoy. |
| Sin cuenta: «Iniciar sesión» y «Crear cuenta» | Segmentado de P-21 B, `api.link`, `api.register` y la recuperación de `submitEntry117` | Mismas reglas de #520: contraseña nueva de 8 o más y no común, «Una administradora aprueba tu cuenta y elige qué puedes cambiar.» y «Cuando te den acceso, inicia sesión.». Con un formulario abierto, la pantalla muestra solo ese formulario (P-21, ronda 2). |
| Lo hecho sin cuenta al entrar | Ventana de P-40 y P-43 (`LOCAL_COPY`) | «Llevarlo a mi cuenta» primero, «Seguir sin cuenta» y «Borrar de este teléfono y entrar» al final. Nada se borra sin esa elección. |
| Entrar con otra cuenta con trabajo sin enviar | Decisión de P-13 (`SWITCH_COPY`) y lo apartado por cuenta | Ninguna salida borra; lo apartado solo lo envía o borra su cuenta dueña con su contraseña. |
| Con cuenta: nombre, rol y límites | `rightsLine` y `limitsLine` | «Administradora: cambia todo y aprueba personas.» o la línea de colaboradora con sus límites. |
| Guardado, Cambiar contraseña, Cambiar de cuenta | Filas de P-21 B y P-25 B-R2 | Guardado abre el estado de guardado; Cambiar contraseña abre la pantalla de B-R2. |
| Cerrar sesión | `ConfirmSheet` de `DeviceScreen` y `api.signOut` | «¿Cerrar sesión?» con «Lo de la cuenta sigue guardado.» o el conteo de cambios que quedan apartados. |
| Borrar mi cuenta | Hoja de P-21 y `api.deleteMyAccount` | Al final y aparte. Pide la contraseña, dice que el correo deja de servir, que este navegador borra lo suyo, que lo del taller se queda y cuántos cambios se pierden; «Conservar mi cuenta» la cierra. La última administradora no puede: el servidor lo dice antes de borrar nada. |
| Personas del taller | Fila de P-35 solo para administradoras | Abre Personas de #557. Una colaboradora que llega al destino de Personas ve Mi cuenta (decisión de #557). |
| Ayuda y recorrido | `HelpScreen` | «Volver a ver la bienvenida» abre la entrada v1.17 con su «Volver» (`replayWelcome`). «Lo que guardas», el aviso de sin internet y «Revisar que todo guarde bien» se quedan igual. |
| Versión | `app.json` | La línea «Versión X · Web» lee `expo.version` de `app.json`, como `More117` y `ConnectedEntry117`, en lugar del texto fijo; `appVersion.test.ts` sigue comparando `app.json` con `package.json` y comprueba que Ayuda use esa versión. Con #551 la web dice 0.6.3. |

Cambio de cuenta y salida: al cerrar sesión, cambiar o borrar la cuenta, la pantalla deja de mostrar datos de la cuenta anterior en el mismo instante, como pide #520; la entrada v1.17 o la vista sin cuenta toman su lugar según `entryPolicy117`. Si el despliegue no permite entrar sin cuenta (`allowGuest` falso), cerrar sesión lleva a la entrada v1.17.

Solicitud pendiente y sin acceso: una cuenta pendiente ve «Cuando te den acceso, inicia sesión.» y ningún dato del taller. Una cuenta en `sin_acceso` (#557) recibe al entrar un aviso de que ya no tiene acceso a este taller y de que una administradora puede devolvérselo, sin datos del taller. Sus teléfonos siguen borrando lo suyo al conectarse (D-054).

Autoridad: la web solo oculta. Entrar, crear cuenta, borrar la cuenta y la regla de la última administradora los decide el servidor de cuentas existente; una sesión revocada durante cualquier acción no muestra nada de la cuenta y conserva lo escrito en el formulario.

Preguntas abiertas para el orquestador:

1. Textos de v1.17. Necesito el bloque de Mi cuenta y de Ayuda y recorrido del HTML v1.17, como pasó con #558. En especial: qué contiene «Recorridos, decisiones y supuestos» en Ayuda y recorrido (¿solo la bienvenida y los recorridos de P-39, o una lista de decisiones y supuestos?), y si Mi cuenta de v1.17 trae Guardado, Cambiar contraseña y Cambiar de cuenta o solo entrar, cerrar sesión y borrar la cuenta. Mientras tanto se usan los textos autorizados de la tabla.
2. Borrar mi cuenta en `sin_acceso`. #558 dice que una cuenta en «Sin acceso» se borra a los 90 días «o antes con su propia baja ("Borrar mi cuenta")». Recomiendo que el servidor de #557 acepte `deleteMyAccount` con contraseña para una cuenta `sin_acceso` y que este destino lo ofrezca junto al aviso de sin acceso, porque es la forma de borrar sus datos antes del plazo. Si no, el aviso solo dice que pida el acceso a una administradora.

## Risks / Trade-offs

Contenido de otra cuenta a la vista tras salir o cambiar: se prueba que el destino se vacía al cambiar `session.author` y que la sesión revocada no muestra nada. Pérdida de lo hecho sin cuenta o de lo no enviado: se reutilizan P-13, P-40 y P-43 sin tocarlos y se prueba que ninguna salida borra sin la elección. Taller sin administradora: lo impide el servidor (`last_admin`) y se prueba con la última administradora. Versión distinta de la instalada: la línea lee `app.json` y la prueba lo compara. Pantalla de cuenta larga a 200 %: se mantiene la regla de una tarea por pantalla con el formulario abierto.

## Migration Plan

Sin migración: se usan las mismas cuentas, la misma sesión y el mismo almacenamiento local. Reversión: volver a mostrar el aviso de pendiente en las filas Mi cuenta y Ayuda y recorrido y en el ícono de la cabecera; las cuentas siguen gestionándose desde la entrada v1.17 de #520 y lo apartado se recupera al volver a entrar con su cuenta.
