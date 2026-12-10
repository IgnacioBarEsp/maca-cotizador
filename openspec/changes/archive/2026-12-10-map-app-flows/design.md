## Contexto

La landing se recorre de arriba abajo: no guarda datos, casi no tiene estados e Ignacio la juzgaba en vivo. La app tiene flujos con pasos, dinero y vueltas atrás, y nadie los había escrito. #216 dejó una sola fuente de diseño (08) y #218 dejó las instrucciones veraces. Este change agrega lo que faltaba antes de dibujar: el flujo.

## Decisiones

1. **El registro vive en `product/app/src/flows/`.** Queda junto al código que vigila y corre en la suite de `product/app` (vitest, `src/**/*.test.ts`) y en la CI de producto. Está fuera de `src/ui` y `src/shell`, así que no es un cambio visible y la regla `ui-design` no aplica. La app no lo importa.
2. **Pantalla, definida por el código.** Una pantalla es un componente que dibuja `<Screen>` o `<BackBar>`, o la raíz de una pestaña en el shell. Así se encuentran 24 componentes, sin listas a mano. El código se lee con el parser de TypeScript, que ya es dependencia de la app: cuenta funciones, funciones flecha y componentes envueltos en `memo` o `forwardRef`, en las carpetas y sus subcarpetas. Las páginas internas, como el formulario de entrega dentro del detalle, son pasos de su pantalla y no pantallas propias.
3. **Acción que borra o mueve dinero, definida por su etiqueta.** Las etiquetas de texto del código que empiezan con:
   - Borrar, Quitar, Eliminar, Anular, Descartar, Restaurar, Salir sin guardar;
   - Cancelar pedido, Cancelar cotización;
   - Liquidar, Pagó todo, Guardar pago, Guardar venta, Confirmar pedido;
   - Olvidé mi clave.
   
   La lista vive en `GUARDED_VERBS` de `contract.ts`; una acción con otro verbo se agrega a la lista en el mismo change. Se leen con el parser, sin comentarios. Las partes variables, también las de un texto JSX, se escriben «…». Se buscan en `src/ui`, `src/shell`, `src/quote` y `src/order`.
4. **Cinco vueltas atrás:**
   - **confirmar:** se confirma en su lugar;
   - **deshacer:** ofrece «Deshacer»;
   - **sin-guardar:** no se guarda hasta otra acción;
   - **inverso:** otra acción a la vista la revierte;
   - **pendiente:** hoy no tiene vuelta atrás.
   
   Una pendiente necesita el issue que la resuelve (#141). Así el contrato no obliga a cambiar pantallas en este change y tampoco esconde el hueco.
5. **Toques del recorrido real.** El recorrido automatizado de la fase A de alma v2 se repitió la noche del 9 de diciembre sobre la exportación web de `main` y dio los mismos toques que en la mañana. Las capturas y su guion siguen en la carpeta privada ignorada. F-16 y F-17 se cuentan en el código porque el recorrido no los provoca.
6. **Orden de costo.** Primero van los flujos con hallazgos graves, que dejan a la florista perdida o con un dato mal; después, por toques. La recomendación de por dónde empezar es una propuesta: Ignacio decide en #127 y #141.
7. **La skill es corta y remite.** `flow-design` tiene cinco pasos, de ubicar la tarea a diseñar con 08, y no repite reglas de 08.
