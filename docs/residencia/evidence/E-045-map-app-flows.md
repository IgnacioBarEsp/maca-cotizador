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
| Suite de `product/app` | `npx vitest run`: 600 de 600 en 56 archivos; `node --test`: 9 de 9 |
| `npx tsc --noEmit` | Sin errores |
