# Ajustes del taller y Personas · #557

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/557) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ramos y detalles](E-545-ramos-detalles-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-117. Ajustes del taller, Personas del taller y Sin acceso de v1.17. |
| Huecos | Apariencia, Acceso y Compras en Ajustes; listas del taller con su conteo y confirmación por palabra; Personas con Por aprobar, Con acceso y Sin acceso. |
| Alcance | Ajustes abre desde Más para todas; Acceso y Datos del taller solo para administración. Personas solo para administración y nunca sobre la propia cuenta. |
| Símbolo | Los chevrones y el foco inicial en «Cancelar» se conservan de la casa; las etiquetas de acciones guarded son literales. |
| Familia | Papel, tipografía, botones y hojas de v1.17; sin dependencias nuevas. |

F-25 web. Ajustes del taller se conecta a la entrada sin cuenta de `entryPolicy117`, al modo de descuento de `shelf117` y a «Apariencia», que guarda en el mismo almacén de preferencias de #548 (`savePrefs117`) y la web se repinta al momento. El borrado en lote de «Datos del taller» (`binnedAt117` y `binBatch117`) está apagado (`BATCH_BIN_ENABLED117 = false`) y se enciende con #555. Personas del taller usa las operaciones de cuentas del servidor: aprobar, rechazar, cambiar, quitar y devolver. Quitar marca `removed_at` y `removed_by` en la fila y la API la expone como `sin_acceso` durante 90 días; el proceso diario de retención borra las filas con `removed_at` vencido y la baja propia también la borra. `status` sigue guardando solo `pendiente` o `activa`; una función compartida (`effectiveAccountStatus`) deriva `sin_acceso` cuando `removed_at IS NOT NULL` en todas las lecturas, y autenticación, sincronización y conteo de administradoras excluyen cuentas quitadas. La migración 0006 es aditiva (`ALTER TABLE accounts ADD COLUMN removed_at/removed_by` e índice nuevo), sin `DROP`, `RENAME`, `DELETE` ni recrear la tabla, porque producción guarda cuentas reales y la auditoría de publicación bloquea migraciones destructivas. Las etiquetas literales se declaran en el registro de flujos.

## Resultados

- La cuenta quitada queda en `Sin acceso` con rol, permisos y fecha de baja, sale de la lista de acceso y sus teléfonos reciben `device_revoked` con `revoked: 'account'`.
- Una cuenta borrada por ella misma desde otro teléfono ya no tiene fila: sus teléfonos reciben además `reason: 'deleted'` (campo opcional; la app anterior lo ignora) y la app dice «Tu cuenta se borró. Puedes crear una nueva o seguir sin cuenta.» sin abrir «Sin acceso».
- Vincular una cuenta con `removed_at` responde `not_allowed` con `account: 'sin_acceso'` aunque siga o vuelva a estar en la lista de acceso, y no limpia `removed_at`; solo «Devolver acceso» de una administradora la reactiva.
- En legado, quitar a una fundadora sin fila crea su fila con `removed_at` y `removed_by`, así que aparece en «Sin acceso» y «Devolver acceso» la reactiva.
- `devolver` restaura `activa` y sus permisos; en taller aislado rota credenciales como `aprobar`. Repetir `devolver` responde 404 sin duplicar la lista de acceso.
- La última administradora sigue protegida: no se cambia a sí misma por Personas y su baja propia responde `last_admin`; en legado una fundadora en la lista de acceso sin fila cuenta como administradora.
- `requestAccess` y el vínculo de una cuenta `sin_acceso` responden `not_allowed` con `account: 'sin_acceso'`; la app lo traduce a `SinAccesoError` y nunca a «Revisa tu internet».
- `forgetRemovedAccounts` olvida a los 91 días, conserva a los 89 y corre en la retención diaria aunque no haya plazos de registros.
- El servidor ya acepta el lote de la Papelera aunque la interfaz siga apagada hasta #555: la administradora aparta y recupera con `update` el mismo instante y lote; una colaboradora recibe `forbidden` al enviar cualquiera de los dos campos, incluido un valor vacío, en un alta o una edición.
- La migración 0006 es aditiva: añade `removed_at` y `removed_by` a `accounts` sin recrear la tabla ni perder filas o columnas existentes; `status` sigue en `pendiente`/`activa` y `sin_acceso` es el estado efectivo derivado de `removed_at IS NOT NULL`. Una prueba aplica 0001..0006 sobre cuentas existentes y comprueba que 0006 no contiene `DROP`, `RENAME` ni `DELETE`; el guardián de migraciones destructivas la aprueba sin excepción.

Datos sintéticos: cuentas `@ejemplo.test`, ramos, insumos y clientes ficticios; ninguna captura ni dato privado entra al repositorio.

## Control

Vuelta v2, corridas completas: `npx tsc --noEmit` sin errores en `shared`, `app` y `server`. En `product/shared`, 46 archivos y 637 pruebas en verde. En `product/app`, 223 archivos y 2790 pruebas en verde, incluido el contrato de flujos (`src/flows`, 11 pruebas) con las cinco acciones guarded y F-25. En `product/server`, 37 archivos y 407 pruebas en verde; el registro «Worker's code had hung» de workerd ya aparece igual en la base sin estos cambios (404 pruebas) y no hace fallar ninguna. e2e: «pendiente de la corrida del orquestador».

## Revisión adversarial

| Vuelta | Blocker | Major | Minor | Estado |
|---|---|---|---|---|
| v2 (otra silla, contexto limpio) | 0 | 0 | 6 | Los seis corregidos: cuenta borrada distinta de quitada (m4), E-557 y F-25 al día con el lote apagado hasta #555 (m6), fundadora de legado con fila al quitarla (m7), vincular no reactiva una cuenta quitada (Minor 4), reversión del Worker tras 0006 (Minor 5) y prueba del lote con `update` (Minor 6). |

## Verificación del cierre

Se contrastaron Ajustes y Personas con P-117 del HTML v1.17. En Ajustes se conservan Apariencia, Acceso y Compras. Sin invitadas en este despliegue, el interruptor queda visible y deshabilitado para administración. El panel de borrado por lote queda fuera del recorrido hasta #555. Personas agrupa solicitudes, personas con acceso y retiradas. En una hoja se confirma la baja. Volver regresa a la lista y Cancelar conserva el foco inicial en la confirmación. La confirmación y el aviso en Noche usan los fondos del tema. Al aumentar el texto al 200 %, la hoja requiere desplazamiento vertical.

Paquete web sintético. Pasaron Edge a 1366 × 850, WebKit a 390 × 844 y WebKit a 360 × 800 con texto al 200 %. Se guardó y retomó el modo de compras. Se cambió a Noche, se aprobó una solicitud, se guardó un permiso, se quitó acceso y se devolvió sin duplicados. El ensayo de primera fase dejó la acción deshabilitada y mostró su motivo. Las comprobaciones de contraste de título, párrafo y Cancelar superaron 4,5 a 1. Capturas privadas locales 557-shots-edge-05, 557-shots-webkit-05, 557-shots-zoom-05 y 557-shots-hold-06. WebKit registró el aviso conocido de interactive-widget. El primer intento de arrancar Edge con el paquete local de WebKit cerró antes del ensayo. Edge pasó al usar su instalación de Playwright habitual.

Aplicación 2839 y 63 de scripts. Dominio 637. D1 59 en cuentas, identidad aislada y sincronización. Flujo de publicación 26 pruebas, incluidos un UUID que no coincide y cabeceras duplicadas. La migración aditiva conserva la cuenta y la lista de acceso mientras la baja está en pausa. El servidor rechaza cambios de Papelera de una colaboradora y conserva la recuperación de administración. Revisión independiente final de código sin Blockers ni Majors. El ensayo de migración, la devolución de acceso y las sondas de reversión usan datos sintéticos. Faltan las dos publicaciones efectivas del taller.


## Reversión en dos publicaciones

La migración 0006 añade dos columnas y un índice. Una versión anterior a 0006 ignora las marcas de retiro de acceso. Desde el primer despliegue con esta migración, el flujo del taller mantiene Quitar acceso desactivado en la aplicación y el Worker con `preparar_reversion_personas=true`. Tras confirmar esa publicación, una segunda quita la pausa. La segunda exige que la API devuelva la revisión de Personas y que identifique el mismo Worker que el flujo guardó para revertir. Cada despliegue conserva el control de respaldo y el punto de regreso de D1 cuando hay migraciones.

Tras habilitar Quitar acceso, conservar como límite inferior de reversión la primera versión compatible. Si hay que retirar una cuenta durante la preparación, esperar a la activación y operar desde Personas. Una cuenta ya retirada se puede devolver desde otra cuenta administradora. El borrado y la recuperación de listas siguen reservados a #555. Ver [límites](../descartadas.md).
