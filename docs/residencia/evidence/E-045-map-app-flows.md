# E-045: los flujos antes que las pantallas

Issue: [#219](https://github.com/IgnacioBarEsp/maca-cotizador/issues/219). Change: `map-app-flows`. Fecha: 9 de diciembre de 2026.

## Qué cambió

La app ahora tiene un mapa de sus tareas, [10 Flujos](../ux/10-flujos.md), y un contrato que lo vigila. Antes de diseñar una pantalla se ubica su flujo, como pide el paso 0 de [08](../ux/08-protocolo-de-diseno.md).

| Pieza | Antes | Después |
|---|---|---|
| Mapa de flujos versionado | No existía | 19 flujos con pasos, lugar de cada acción, toques, lo que viaja de un paso al siguiente, salida y estado final |
| Pantallas con flujo | Ninguna prueba lo sabía | 24 de 24, vigiladas por `flowContract.test.ts` |
| Acciones que borran o mueven dinero | Sin inventario | 35 declaradas: 16 confirman, 3 ofrecen «Deshacer», 8 no se guardan hasta otra acción, 4 tienen su inversa a la vista y 4 no tienen vuelta atrás (#141) |
| Skill de flujos | No había | `flow-design`, activa en los arneses que cargan skills |
| Paso 0 de 08 | Dato o nombre, modelo mental | Además, la pantalla se ubica en su flujo |

## El contrato

`product/app/src/flows/` guarda:
- el registro (`registry.ts`);
- las funciones que leen el código con el parser de TypeScript (`contract.ts`): ven funciones, funciones flecha y componentes envueltos en `memo` o `forwardRef`, en las carpetas y sus subcarpetas, sin comentarios;
- la prueba (`flowContract.test.ts`).

La prueba falla en tres casos, y cada uno tiene su caso negativo:
- una pantalla no está en ningún flujo;
- un paso apunta a una pantalla que no existe;
- una acción que borra o mueve dinero no declara su vuelta atrás.

Una acción sin vuelta atrás tiene que nombrar el issue que la resuelve.

## Cómo se contaron los toques

El recorrido automatizado de la fase A de alma v2 se repitió la noche del 9 de diciembre sobre la exportación web de `main`. Se corrió a 360 × 800, con el catálogo y la clienta ficticios.

Resultado:
- 100 pasos;
- 0 errores de consola;
- los mismos toques por flujo que en la mañana.

Solo cambiaron textos. Por ejemplo, «Pasar a producción» ahora es «Empezar a armar».

Las capturas y el guion siguen en la carpeta privada ignorada. F-16 y F-17 se contaron en el código.

## Los 5 flujos que más cuestan

1. F-08 y F-09, el detalle del pedido.
2. F-07, cobrar.
3. F-06b, venta en tienda.
4. F-06, apartar.
5. F-02, el precio.

La recomendación es empezar por el detalle del pedido. El razonamiento está en [10 Flujos](../ux/10-flujos.md#los-5-flujos-que-más-cuestan). El comentario de entrega está en [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127#issuecomment-7573118009).

## Validaciones

| Comprobación | Resultado |
|---|---|
| `npx vitest run src/flows` | 8 de 8 |
| Suite de `product/app` | `npx vitest run`: 601 de 601 en 56 archivos; `node --test`: 9 de 9 |
| `npx tsc --noEmit` | Sin errores |
| Ensayo de rollback | En una worktree temporal se revirtieron los dos commits del change: el árbol quedó igual a `main` (5edde60) y `project-os sync --check` dio IN_SYNC |

La carpeta del archivo lleva la fecha UTC que pone OpenSpec (10 de diciembre); el trabajo es del 9 de diciembre en México.

## Revisión adversarial

Se hizo en un contexto limpio sobre `3a101df`. Encontró 0 Blockers, 2 Majors, 8 minors y 1 pregunta. Confirmó que nada visible cambia: el diff en `product/` toca solo `src/flows/` y la app no lo importa. Todo se corrigió en `58e33df`:

| Hallazgo | Corrección |
|---|---|
| M1 · Una pantalla escrita como función flecha no se detectaba, y su `<Screen>` se le atribuía a la función anterior; las subcarpetas no se leían | `contract.ts` lee con el parser de TypeScript (funciones, funciones flecha, `memo` y `forwardRef`); la prueba lee subcarpetas y tiene casos negativos con una función flecha en un archivo nuevo y en uno existente |
| M2 · Faltaban «Restaurar fechas de México» y «Salir sin guardar los últimos cambios», y la spec prometía más que la lista de verbos | Verbos `Restaurar` y `Salir sin guardar`; la primera queda pendiente de #141 y la segunda es parte de una confirmación; la spec habla de los verbos que el contrato lista (`GUARDED_VERBS`) |
| m1 a m3 · Texto JSX con variables, comentarios dentro de strings y llaves anidadas | El parser los resuelve; la prueba de etiquetas cubre los tres casos |
| m4 · Casos negativos atados a pantallas reales | Registro y archivos sintéticos |
| m5 · F-17 y F-14 | F-17 cuesta 2 toques y F-14 cuesta 5, contados en el código: el recorrido se detuvo en el formulario |
| m6 · «Guardar venta» y «Confirmar pedido» del asistente no piden confirmación | Pasan a inversas: 16 confirman y 4 son inversas |
| m7 · Fechas, orden y tamaño | La historia y el índice de evidencias quedan en orden; el README mide 111 líneas; la fecha UTC de OpenSpec queda anotada |
| m8 · El ensayo de rollback no se había hecho | Hecho en una worktree temporal (tabla de validaciones) |
| Pregunta · Toques comprobables y la suma de 27 | Los toques de cada flujo están versionados en `registry.ts` y en «Pasos por flujo»; el guion y las capturas siguen privados. La suma usaba el caso largo de cobrar, que incluye anular un pago: la venta completa cuesta 25 toques. El comentario de #127 se corrigió |
