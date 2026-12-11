# Estudio: Ayuda y Cuenta (#174, #175)

Solo estudio, sin código de la app. Base: `main` en 715a1b0 y el borrador del manual (#68, rama `nube/68-manual-usuario`, f406917). No incluye datos de contacto: el destino de soporte de #175 se custodia fuera del repositorio.

## Qué ya existe en main

### Cuenta (#174)

| Qué | Dónde |
|---|---|
| Fila «Tu cuenta y este teléfono», que abre `DeviceScreen` | `product/app/src/ui/settingsRows.ts:49`, `AjustesScreen.tsx:61` y `:256` |
| Entrar con correo y contraseña (vincular este teléfono) | `DeviceScreen.tsx:51-56`, `shell/useSession.ts:433` (`link`) |
| Aviso de que sin cuenta todo se queda en el teléfono y se reemplaza al entrar | `DeviceScreen.tsx:49` |
| «Guardar todo ahora», cambios por enviar y estado de guardado | `DeviceScreen.tsx:58-65`, nombres de estado en `:13-20` |
| Avisos «Cambios que no se pudieron guardar» y «Cambios al mismo tiempo», en la misma pantalla que la cuenta | `DeviceScreen.tsx:69-106` |
| Resumen de guardado en la fila de Ajustes | `ui/saveStatus.ts:18-25` |
| Borrar lo de este navegador («Olvidé mi clave»), solo en la pantalla de clave web | `shell/Root.tsx:142` y `:148`, `useSession.ts:259` |
| Servidor: revocar un teléfono con contraseña reciente y cuenta en la lista de acceso | `product/server/src/index.ts:83-87`, `auth.ts:169` |

### Ayuda (#175)

| Qué | Dónde |
|---|---|
| Pantalla «Ayuda» con regreso a Ajustes | `ui/HelpScreen.tsx:44-46`, fila en `settingsRows.ts:50` |
| Diagnóstico: código del teléfono, almacén, funciona sin internet, versión y plataforma | `HelpScreen.tsx:48-51` |
| «Revisar que todo guarde bien» sobre un almacén temporal, con estados de ejecución y error | `HelpScreen.tsx:20-40` y `:52-57` |
| Versión visible amarrada a `app.json` y `package.json` por prueba | `HelpScreen.tsx:51`, `ui/appVersion.test.ts` |
| Mecanismo para abrir WhatsApp (hoy solo para el teléfono de una clienta) | `platform/clientContact.ts:4-7` |

## Qué falta de verdad

### #174

1. **Separar destinos.** Una sola fila y una sola pantalla mezclan acceso, guardado y avisos. Faltan las filas «Cuenta» y «Guardado y avisos» y sus rutas (`settingsRows.ts:43-51` solo tiene `cuenta`).
2. **Cerrar sesión en este teléfono.** `SessionApi` no expone nada para salir (`useSession.ts:575-596`). El servidor ya revoca (`auth.ts:169`), pero la app nunca lo llama. Falta también la salida protegida: contar cambios sin enviar, ir a Guardado o cancelar.
3. **Cambiar contraseña.** No hay nada en la app ni en el servidor.
4. **Mostrar el correo con sesión.** Con sesión solo dice «Entraste con tu cuenta» (`DeviceScreen.tsx:47`).
5. **Aviso de privacidad.** No hay enlace. Depende del aviso aprobado y publicado (intervención manual pendiente).
6. **Solicitar acceso por invitación.** Sin pantalla. Depende de confirmar la ruta del piloto (intervención manual pendiente).

### #175

1. **Preguntas frecuentes** con respuesta en el lugar, una abierta a la vez. No existe nada.
2. **«Contactar a Ignacio»** con WhatsApp sin texto prellenado, sin datos del taller, y una salida si no abre. `openClientContact` sirve de modelo, pero valida teléfonos de clientas y no tiene salida de error.
3. **Diagnóstico plegado al final.** Hoy el diagnóstico es toda la pantalla.

Riesgo de orden: si #175 sale antes que #174, las respuestas que mencionan «Guardado y avisos» apuntarían a una pantalla que aún no existe. Hoy el destino real es «Tu cuenta y este teléfono».

## Propuesta de preguntas frecuentes

Sacadas del borrador del manual. Las cuatro primeras son las que pide #175. Las demás son candidatas por si se amplía la lista.

1. **¿Dónde veo las cotizaciones que no he cerrado?** En Cotizar, en «Pendientes». «Ver todas» abre todas. (Manual §1)
2. **¿Cómo le mando una cotización a mi clienta?** En la cotización toca «Ver tarjeta» y luego «Compartir». Cuando la mandes, toca «Ya la envié». (Manual §1)
3. **¿Puedo trabajar sin internet?** Sí. Lo que guardas se queda en el teléfono y se envía solo cuando vuelve el internet. En Ajustes ves cuántos cambios faltan por enviar. En iPhone, abre MACA desde tu pantalla de inicio. (`saveStatus.ts:23`, `DeviceScreen.tsx:109`)
4. **¿Cómo cambio la vigencia y el anticipo?** En Ajustes, «Reglas de tus cotizaciones». Cambia «Días de vigencia» y «Anticipo para reservar (%)» y toca «Guardar reglas». (`QuoteRulesScreen.tsx:57-61`)
5. **¿Cómo calcula MACA mis precios?** Precio = lo que te cuesta × tu factor. Se cambia en Ajustes, «Precios y descuentos». (Manual §5.1)
6. **¿Por qué no me deja cambiar precios?** Primero tienes que entrar con tu cuenta. (Manual §5.1)
7. **¿Qué ve mi socia?** Lo que guardas con tu cuenta, ella también lo ve. (Manual §0.3)
8. **MACA se bloqueó, ¿perdí algo?** No. Se bloquea sola tras cinco minutos. Desbloquea con tu huella, tu PIN o tu clave. (Manual §0.2)
9. **¿Qué pasa si toco «Olvidé mi clave»?** Borra lo de ese navegador, también lo que no se ha enviado. Lo demás vuelve al entrar con tu cuenta. Antes, pregunta a tu socia si tiene todo al día. (Manual §0.2)
10. **Me sale «Hay avisos por revisar», ¿qué hago?** Abre el aviso desde Ajustes y revisa cada uno antes de quitarlo. (Manual §6; el destino cambia con #174)
11. **¿Cómo aparto un pedido de una cotización aceptada?** En la tarjeta toca «Convertir en pedido». (Manual §1 y §2.2)

Pendiente de confirmar: si la lista debe quedarse en cuatro, como pide #175, o crecer con las candidatas 5 a 11.
