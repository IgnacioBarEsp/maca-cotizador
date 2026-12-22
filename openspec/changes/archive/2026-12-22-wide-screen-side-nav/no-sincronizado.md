# Requisitos que no se sincronizaron

Al cerrar este change el 21 de diciembre de 2026 se comparó cada requisito con el código publicado. Los de abajo
ya no rigen, así que no entraron a `openspec/specs/`. Se conserva su texto original como historia.

## The house window fits the screen at any text size

Capacidad: `product-experience` · operación: ADDED. **Por qué no rige:** #416 cambió las ventanas de la casa por hojas; `ConfirmWindow` quedó sin usos (`product/app/src/ui/kit.tsx`).

~~~markdown
### Requirement: The house window fits the screen at any text size

The house window SHALL size itself with the text scale the platform reports, which on the web SHALL be read from the browser's text size and not from `fontScale`. It SHALL never be taller than the screen minus its margins; when its answers do not fit it SHALL scroll inside, and when it fits neither below nor above its control it SHALL open on the side with more room, pulled back inside the screen.

#### Scenario: Text at 200 % on the web

- **WHEN** the florist with the browser text at 200 % opens a house window at 360 × 800
- **THEN** the whole window lies inside the screen and every answer can be reached without cutting a button.
~~~
