# Requisitos que no se sincronizaron

Al cerrar este change el 21 de diciembre de 2026 se comparó cada requisito con el código publicado. Los de abajo
ya no rigen, así que no entraron a `openspec/specs/`. Se conserva su texto original como historia.

## The agenda says what comes next and what is left to charge

Capacidad: `product-orders` · operación: ADDED. **Por qué no rige:** #416 rehízo la lista de pedidos: ya no existen «La próxima entrega» ni «Falta cobrar» en los renglones (`product/app/src/ui/OrdersScreen.tsx`, `TodayScreen.tsx`).

~~~markdown
### Requirement: The agenda says what comes next and what is left to charge

When «Hoy» or «Mañana» has no deliveries and no search is written, the agenda SHALL show, under the empty line, a row «La próxima entrega: {día} · {N} pedido(s)» for the next day with orders that are neither cancelled nor delivered; tapping it SHALL show «Mañana» or «Próximos días». A row of an order that is not cancelled and has a balance SHALL say «Falta cobrar» in its detail line. «Venta en tienda» SHALL sit right under the search, next to the list.

#### Scenario: An empty today with orders on Tuesday

- **WHEN** today has no deliveries and two orders are due on Tuesday
- **THEN** the agenda says «Hoy no hay entregas.» and «La próxima entrega: … · 2 pedidos», and tapping it shows «Próximos días».

#### Scenario: An order with a balance

- **WHEN** an order of $680.00 has a $340.00 payment
- **THEN** its row says «Falta cobrar» and shows $340.00.
~~~

## The editor names what it shows before sending

Capacidad: `product-quoting` · operación: ADDED. **Por qué no rige:** #416 rehízo el editor de la cotización (`product/app/src/ui/QuoteFlow.tsx`); esos rótulos ya no existen.

~~~markdown
### Requirement: The editor names what it shows before sending

The quote editor SHALL show, next to each percentage price other than 100 %, its distance from the full price («−31 %» for «al 69 %», «+20 %» for «al 120 %»). The foot action that opens the preview SHALL read «Ver la cotización para enviar». The «Para» row without a client SHALL read «Elige a la clienta» and carry a chevron that points down while closed and up while open.

#### Scenario: A discounted price

- **WHEN** the workshop rule has the prices «100 %» and «69 %»
- **THEN** the editor shows «al 69 %» followed by «−31 %» in the secondary tone, and «al 100 %» without a distance.

#### Scenario: Opening the preview

- **WHEN** the florist taps «Ver la cotización para enviar» without an assigned client
- **THEN** the «Para» row, which read «Elige a la clienta», opens the client search as before.
~~~
