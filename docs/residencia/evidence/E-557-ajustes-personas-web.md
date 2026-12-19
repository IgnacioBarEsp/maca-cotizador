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

F-25 web. Ajustes del taller se conecta a la entrada sin cuenta de `entryPolicy117`, al modo de descuento de `shelf117` y a los lotes de la Papelera con `binnedAt117` y `binBatch117`. «Apariencia» se conecta al store de preferencias de #548 (`night`) al fusionar #548; por ahora usa la preferencia local. Personas del taller usa las operaciones de cuentas del servidor: aprobar, rechazar, cambiar, quitar y devolver. Quitar marca `removed_at` y `removed_by` en la fila y la API la expone como `sin_acceso` durante 90 días; el proceso diario de retención borra las filas con `removed_at` vencido y la baja propia también la borra. `status` sigue guardando solo `pendiente` o `activa`; una función compartida (`effectiveAccountStatus`) deriva `sin_acceso` cuando `removed_at IS NOT NULL` en todas las lecturas, y autenticación, sincronización y conteo de administradoras excluyen cuentas quitadas. La migración 0006 es aditiva (`ALTER TABLE accounts ADD COLUMN removed_at/removed_by` e índice nuevo), sin `DROP`, `RENAME`, `DELETE` ni recrear la tabla, porque producción guarda cuentas reales y la auditoría de publicación bloquea migraciones destructivas. Las etiquetas literales se declaran en el registro de flujos.

## Resultados

- La cuenta quitada queda en `Sin acceso` con rol, permisos y fecha de baja, sale de la lista de acceso y sus teléfonos reciben `device_revoked` con `revoked: 'account'`.
- `devolver` restaura `activa` y sus permisos; en taller aislado rota credenciales como `aprobar`. Repetir `devolver` responde 404 sin duplicar la lista de acceso.
- La última administradora sigue protegida: no se cambia a sí misma por Personas y su baja propia responde `last_admin`; en legado una fundadora en la lista de acceso sin fila cuenta como administradora.
- `requestAccess` y el vínculo de una cuenta `sin_acceso` responden `not_allowed` con `account: 'sin_acceso'`; la app lo traduce a `SinAccesoError` y nunca a «Revisa tu internet».
- `forgetRemovedAccounts` olvida a los 91 días, conserva a los 89 y corre en la retención diaria aunque no haya plazos de registros.
- Los lotes mueven ramos, insumos o clientes a la Papelera con el mismo instante y lote; una colaboradora recibe `forbidden` al quitar `binnedAt117` y la administradora recupera.
- La migración 0006 es aditiva: añade `removed_at` y `removed_by` a `accounts` sin recrear la tabla ni perder filas o columnas existentes; `status` sigue en `pendiente`/`activa` y `sin_acceso` es el estado efectivo derivado de `removed_at IS NOT NULL`. Una prueba aplica 0001..0006 sobre cuentas existentes y comprueba que 0006 no contiene `DROP`, `RENAME` ni `DELETE`; el guardián de migraciones destructivas la aprueba sin excepción.

Datos sintéticos: cuentas `@ejemplo.test`, ramos, insumos y clientes ficticios; ninguna captura ni dato privado entra al repositorio.

## Control

Tipos correctos en `shared`, `app` y `server`. En `product/shared`, 42 archivos y 567 pruebas en verde. En `product/app`, 189 archivos y 2436 pruebas en verde, incluido el contrato de flujos con las cinco acciones guarded y F-25. En `product/server`, 3 archivos y 57 pruebas en verde para cuentas, retención y sincronización. e2e: «pendiente de la corrida del orquestador».

## Recuperación

Desactivar las dos filas de Más y volver al aviso de pendiente. Los registros con `binnedAt117` siguen guardados y una administradora los recupera; las cuentas en `sin_acceso` se devuelven con otra administradora o se olvidan a los 90 días. La migración 0006 solo añade columnas e índice (`removed_at`, `removed_by`) y conserva las filas; no borra ni renombra nada. Ver [límites](../descartadas.md).
