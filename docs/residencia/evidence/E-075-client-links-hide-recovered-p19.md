# E-075 — Clienta borrada (m5) y «Ya lo capturé», P-19 B

El 13 de diciembre de 2026 se rehízo `nube/sync-perdidas-sobre-282` sobre `main` (`50106f5`) en la rama `nube/sync-perdidas-v2`, con solo lo que #262 dejó fuera ([change](../../../openspec/changes/archive/2026-12-14-guard-client-links-and-hide-recovered/proposal.md)). Una cotización nunca apunta a una clienta borrada (m5), y una fila de «Se perdió al restaurar tu cuenta» se puede quitar sin borrar su copia («Ya lo capturé», [P-19 B](../ux/11-galeria.md#pantallas)). Datos ficticios. Esta evidencia sigue abierta: faltan el recorrido en Edge, las capturas, el lector de pantalla y la crítica externa.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| m5 en el motor | PASS | `shared/test/sync-perdidas.test.ts`: se niega con un registro, un alta pendiente, una venta en tienda pendiente y un cambio rechazado; una clienta sin cotizaciones se borra. Mutación: sin la revisión de lo rechazado, la prueba falla. |
| m5 en el Worker | PASS | `server/test/sync-perdidas.test.ts`: `bad_fields:clientId:borrada` en el alta, en el cambio de clienta y en la venta en tienda; un cambio que conserva su clienta se acepta. Mutación: sin la revisión de la venta en tienda, la prueba falla. |
| Ocultar no borra | PASS | `app/src/sync/sync-perdidas.test.ts`: `META.recovered` no cambia; todo oculto deja la sección con «Volver a mostrarlos»; borrar una copia oculta quita su marca. |
| Lo que vuelve a perderse vuelve a verse | PASS | `shared/test/sync-perdidas.test.ts`: tras otra restauración la fila regresa y las dos copias quedan. |
| Cambio de cuenta (D-056) | PASS | `accountLink.test.ts`: lo oculto se aparta con su cuenta y vuelve oculto, solo para lo que está en la lista. |
| Revisión adversarial | PASS tras arreglo | CAMBIOS: 2 Major, 3 Minor, 2 Nit, todo corregido con prueba ([diseño](../../../openspec/changes/archive/2026-12-14-guard-client-links-and-hide-recovered/design.md#revisión-adversarial)). |
| Edge, capturas, lector de pantalla | SKIP | La nube no tiene navegador; tareas 4.2 y 4.3 del change, en la PC. |

### Revisión visual

Respuestas de la mitad de diseño de la revisión, leídas en el código y la galería. No son capturas: esas siguen en SKIP.

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-19 B, por el agente en la nube el 13 de diciembre de 2026, encargo de Orquestador ([galería](../ux/11-galeria.md#pantallas)). |
| Huecos y distancia | Ninguno nuevo: «Ya lo capturé» es otra `ActionRow` en las `ActionRows` de la fila, y la línea de lo oculto es una entrada más de la sección, con su `styles.entry`. |
| Alcance de los patrones | Ninguno nuevo: `ActionRow`, `UndoLine` con su «Deshacer» y la letra chica de `type.small`, como «Solo está en este teléfono.». |
| Símbolos | Ninguno nuevo; sin chevron, porque ninguna de las dos acciones abre otra pantalla. |
| Familia | La misma de P-18 B: «Borrar …» sigue en el rojo de la casa y «Ya lo capturé» va en tinta, arriba, porque conserva la copia. |

## Pruebas

Corridas del 13 de diciembre de 2026 sobre `main` (`50106f5`) más este change:

- `npx tsc --noEmit` en shared, server y app: sin errores.
- Shared: 161 pruebas. Server: 213 y 7 de `node --test`. App: 980 y 15 de `node --test`.
- `openspec:validate` 21 de 21, `check-residency-state --change guard-client-links-and-hide-recovered` y `project-os:check` en PASS.
