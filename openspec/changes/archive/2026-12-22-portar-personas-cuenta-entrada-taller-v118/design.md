# Diseño: portar-personas-cuenta-entrada-taller-v118

## Contexto acotado y canon
El cambio vive en la web del taller (React/Expo web) y en su shell de sesión. El HTML final v1.18, registrado como P-134 en `docs/residencia/ux/11-galeria.md`, es la referencia visual y de comportamiento; no se abren variantes nuevas. El protocolo 08 v2 aplica a cada ajuste visible: mínimos de margen 20, objetivo táctil 48, contraste por par, texto al 200 % sin cortes, teclado y foco de retorno, sin píldoras en la web del taller salvo la excepción expresa de la landing.

## Propiedad y contrato con #651
- **#651:** marco móvil común (cabecera, pie y riel), pantalla de Más/Ajustes, Preferencias y configuración del PIN (activar, cambiar, quitar, bloquear ahora), con su almacén y su persistencia.
- **#654:** Bienvenida/entrada (acceso, alta, recuperación, invitada), superficie de desbloqueo del PIN y su «Olvidé mi PIN», Personas, Mi cuenta/gafete y Ayuda/diagnóstico.
- El PIN tiene una sola fuente: `product/app/src/ui/pinLock117.ts` y las piezas que #651 exponga. #654 no crea otro almacén, otra prueba ni otro interruptor. Cualquier cambio de presentación del teclado o de la hoja se coordina en el mismo contrato y se rebasa sobre la implementación que aterrice primero.
- Los destinos de vuelta se conservan en el shell (`ConnectedQuote117`): `tools.from`, foco de origen y estado de la pantalla de origen. #651 puede cambiar el marco sin alterar esos contratos de navegación.
- **Nota de coordinación (#651/#649, 21 dic 2026):** se revisaron `workshopMore118.ts`, `Settings118.web.tsx`, `prefs117.ts`/`usePrefs117Effect.ts` y el contrato de `PinLock117.web.tsx` en el worktree de #651, y las etiquetas de catálogo de #649 (`Compras`, `Flores e insumos`, `Administrar ramos`). #654 consume `loadPrefs117`/`savePrefs117`/`usePrefs117Effect` para la Noche efectiva y `pinLock117` para el PIN, sin duplicar estado ni configuración; los textos de navegación de Ayuda citan los destinos vigentes de Más/Ajustes y no modifican la navegación propiedad de #651/#649.

## Alternativas consideradas
| Alternativa | Costo/mantenimiento | Licencias/bloqueo | Decisión |
|---|---|---|---|
| Port fiel a P-134 reutilizando los módulos existentes | Bajo: mismas rutas, almacenes y endpoints; cambios concentrados en UI y pruebas | Ninguno nuevo; sin dependencias | **Elegida** |
| Duplicar componentes P-134 para Entrada/PIN/Ayuda | Medio-alto: dos fuentes de sesión, PIN y textos; riesgo de divergencia con #651 | Ninguno nuevo | Rechazada: duplicaría estado y rompería la coordinación con #651 |
| Reescribir el servidor de cuentas o el motor de sesión | Alto: riesgo de romper permisos, última administradora, dispositivos y recuperación | Nuevos contratos y migración | Rechazada: el servidor existente ya cubre la autoridad y los datos reales |

## Personas del taller
- `People117.web.tsx` se viste con el canon P-134 y conserva su lógica de dominio en `order/people117.ts`.
- Datos reales desde la API de cuentas (`account.pending` y lista de personas); grupos Por aprobar, Con acceso y Sin acceso; el contador de solicitudes solo aparece a administración.
- Acciones: aprobar con rol/permissions elegidos, rechazar, guardar permisos, quitar acceso y devolver acceso. No se ofrecen acciones sobre la propia cuenta ni sobre una administradora activa; una persona en Sin acceso no edita permisos hasta que se le devuelva el acceso.
- Conflictos de cuenta decidida en otro teléfono: recargar la lista sin reenviar derechos viejos y mostrar el aviso. Error de red: conservar la lista visible, explicar y permitir reintentar.
- La autoridad sigue en `product/server/src/accounts.ts`: no se agregan endpoints ni se confía solo en ocultar botones.

## Mi cuenta y gafete
- `Account117.web.tsx` conserva sus props y contratos; cambia la composición a gafete P-134 para sesión y pase de invitada. El gafete muestra foto o inicial, nombre, rol, correo o vista local, bio y, para colaboradora, «Mis permisos».
- Acciones existentes: Editar perfil, Cambiar de cuenta, Cerrar sesión, Cambiar contraseña y Borrar mi cuenta, con las mismas confirmaciones y la separación de «Cuenta»/«Guardado y avisos» de #174.
- Estados: carga de perfil sin mostrar «Sin cuenta», sin conexión con reintento, perfil no disponible y error de guardado sin perder el borrador; foto válida (JPEG 240 × 240, 30 KB) y validaciones de nombre/bio.
- Retorno: el shell guarda el origen y el foco al abrir Mi cuenta desde cabecera, Más, Ajustes, Personas o Ayuda, y los restaura al cerrar sin perder el estado de la pantalla origen.
- Cambiar contraseña conserva la comprobación de que la contraseña actual pertenece a la cuenta de este teléfono. Cerrar sesión y borrar cuentan el trabajo pendiente y no lo tocan sin elección; la última administradora es rechazada por el servidor.

## Entrada, invitada, recuperación y PIN
- `Welcome117.tsx`, `Entry117.tsx` y `EntryForm117.tsx` se adaptan al canon: «Iniciar sesión» principal, «Crear cuenta» debajo, «Seguir sin cuenta»/nota/descarga existente al pie. No se genera APK nueva; la descarga Android existente conserva su comportamiento.
- Cuatro caminos con nombre propio: iniciar sesión; crear cuenta y dejar solicitud pendiente; recuperar acceso mediante enlace (sin conceder acceso); seguir sin cuenta cuando la política y la preferencia del taller lo permiten. Crear cuenta no abre el taller hasta aprobación.
- Se preservan los estados de sesión que retienen la entrada (`needs_password`, `update_required`, `revoked`) y `SinAcceso117`; el trabajo pendiente se conserva mientras se recupera.
- Invitada mantiene su espacio local separado (`guest117`/aside). Al vincular una cuenta con trabajo sin cuenta, se mantiene la decisión explícita de llevarlo, seguir sin cuenta o borrarlo. Cambiar de cuenta aparta el trabajo de la cuenta anterior y lo restaura al volver; no se mezcla ni se muestra a otra cuenta.
- El PIN local no cifra los datos: usa prueba PBKDF2, espera persistente tras 5 fallos (30 s con duplicación hasta 15 min), bloquea la interfaz y el árbol accesible, y «Olvidé mi PIN» solo quita el PIN y desbloquea si el cierre de sesión tuvo éxito. La configuración del PIN vive en #651.

## Ayuda y diagnóstico
- `Help117.web.tsx` pasa a diez temas en renglones que abren su hoja/expansión con respuesta breve de hasta 40 palabras y «Leer la respuesta completa» para mostrar el texto v1.17 sin perder contenido; los valores de taller («Supuestos de operación») siguen viniendo de datos reales.
- «Volver a ver» conserva recorridos de taller, bienvenida y precio, con regreso a Ayuda y sin mutar datos.
- Diagnóstico «Revisar que todo guarde bien»: estado de carga, «Todo guarda bien.» cuando pasa y detalle solo cuando falla o hay error de red, con reintento. «Pruebas sin cuenta» y vaciado local solo aparecen en invitada autorizada.
- La vuelta a Ayuda desde Mi cuenta o Más conserva origen y foco; Escape/Volver cierran sin cambiar datos.

## Invariantes, compatibilidad y evidencia
- Sin cambios de esquema, dependencias, servidor, almacenamiento ni sincronización. Se reutilizan claves y formatos actuales.
- Se preservan permisos existentes (`catalogo`, `pedidos`), roles, última administradora, ámbito por cuenta/taller, avisos de trabajo pendiente y reglas de restauración/revocación.
- Evidencia automática: OpenSpec 1.6.0 estricto, pruebas de dominio/UI/contratos y pruebas negativas de autorización, sesión, PIN y trabajo local. Evidencia manual: Edge a 360, 390 y 1280, Día/Noche, 200 %, teclado/lector de pantalla, dos cuentas ficticias, comparación con P-134 y revisión adversarial de código y diseño.
- Rollback: revertir los cambios de UI/adaptadores; los datos, cuentas, permisos y PIN actuales no migran ni se borran.

## Revisión visual
| Revisión visual | Respuesta |
|---|---|
| ¿Hay huecos muertos o acciones lejos de lo que mueven? | El port sigue P-134: cada acción queda junto al dato que mueve; las hojas nacen de su control y no se dejan acciones huérfanas al fondo. Se verificará en capturas a 360 × 800 y 1280. |
| ¿Algún patrón está fuera de su alcance? | Se aplican los patrones de 08 en su alcance: hoja corta para respuestas breves, ventana de la casa para confirmaciones, filas entre filetes para destinos y sin píldoras en la web del taller. |
| ¿Algún símbolo significa dos cosas? | Se conserva el vocabulario de 08: la estrella/círculo solo marca selección en listas, el moño solo en Ajustes/Ayuda/Preferencias/Reglas y los glifos decorativos no llevan acción. |
| ¿Se siente de la misma familia que Clientes y Precios y descuentos? | Sí: papel crema, serif para nombres y títulos, sans para datos y acciones, dorado solo con significado y la misma jerarquía de tablero que Clientes. |
| Elegido por Ignacio | P-134, HTML final v1.18 del taller web, elegido el 21 de diciembre de 2026; sin variantes nuevas. |
