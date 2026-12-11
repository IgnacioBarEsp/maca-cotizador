# Línea base

En `main` (`5e0e175`), `product/app/src/ui/QuoteShareScreen.tsx` ofrece «Compartir» como botón y «Ya la envié» como fila. «Compartir» escribe `enviada` **antes** de abrir la hoja del teléfono: si la florista la cierra, la cotización queda enviada y congelada. Ya enviada, el botón sigue siendo «Compartir»; «Ya aceptó» es la tercera fila y pide confirmar. Al enviar, ‹ Atrás deja de ir al editor y lleva a «Desde un ramo». Al regresar de convertir en pedido una cotización recién hecha se abría un borrador nuevo en lugar de la tarjeta.

`product/shared/src/domain/quote.ts` no permite salir de `enviada` hacia `borrador` y el Worker (`product/server/src/sync.ts`) congela además `sentAt` y `clientId`. El recorrido automatizado mide F-01 en 10 toques y F-05 en 3 · 11.

No cambian la tarjeta que recibe la clienta, el texto compartido, los precios, el esquema de D1 ni el editor (P-03).
