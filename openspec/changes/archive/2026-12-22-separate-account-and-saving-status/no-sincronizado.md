# Requisitos que no se sincronizaron

Al cerrar este change el 21 de diciembre de 2026 se comparó cada requisito con el código publicado. Los de abajo
ya no rigen, así que no entraron a `openspec/specs/`. Se conserva su texto original como historia.

## Ajustes explains itself with real data

Capacidad: `product-experience` · operación: MODIFIED. **Por qué no rige:** la portada de Ajustes es otra desde #416 (`product/app/src/ui/settingsRows.ts`): no hay fila «Guardado y avisos» y el aviso va aparte. La describe `rehacer-experiencia-app`.

~~~markdown
### Requirement: Ajustes explains itself with real data

The «Ajustes» home SHALL list «Precios y descuentos», «Reglas de tus cotizaciones», «Preferencias», «Cuenta», «Guardado y avisos» and «Ayuda». Each entry except «Ayuda» SHALL show a real workshop or phone datum. «Ayuda» SHALL show its name. «Cuenta» SHALL show who is signed in and «Guardado y avisos» SHALL show the saving state of this phone in one line. «Precios y descuentos» SHALL show the principal factor with «sobre tu costo» and, when a catalog bouquet can be computed, its cost and sale price. Validity days and deposit percent SHALL be shown and edited in «Reglas de tus cotizaciones».

#### Scenario: Reading what prices do
- **WHEN** a catalog bouquet costs $200 under the factor and the base is × 2.5
- **THEN** the entry shows «Te cuesta $200, lo vendes en $500» and «× 2.5» with «sobre tu costo».

#### Scenario: Catalog without a priced bouquet
- **WHEN** no bouquet of the catalog has a computable price
- **THEN** the entry shows the base factor without a sample amount.

#### Scenario: Changing the deposit
- **WHEN** the florist changes the deposit percent in «Reglas de tus cotizaciones» and saves
- **THEN** new quotes and the «Reglas de tus cotizaciones» entry use the new percent.
~~~

## «Guardado y avisos» says how saving goes on this phone

Capacidad: `product-experience` · operación: ADDED. **Por qué no rige:** la portada de Ajustes es otra desde #416 (`product/app/src/ui/settingsRows.ts`): no hay fila «Guardado y avisos» y el aviso va aparte. La describe `rehacer-experiencia-app`.

~~~markdown
### Requirement: «Guardado y avisos» says how saving goes on this phone

«Guardado y avisos» SHALL state the saving state in one line, shared by its Ajustes entry and its screen: «Todo guardado · hora» after a read of the account, «Sin conexión · N en espera» or «Sin respuesta · N en espera» while changes wait, «N cambio(s) con conflicto» when every notice is a conflict, and the existing state words otherwise. A state that needs action SHALL show in the danger color. The screen SHALL hold «Guardar todo ahora», what a restore lost, rejected changes and conflicts. Without an account or with an expired password it SHALL offer a row that opens «Cuenta». Ajustes SHALL NOT show a separate banner for these states.

#### Scenario: Offline with changes waiting
- **WHEN** the phone is offline with two changes waiting
- **THEN** the entry reads «Sin conexión · 2 en espera».

#### Scenario: A conflict waits
- **WHEN** the only notice is one conflict
- **THEN** the entry reads «1 cambio con conflicto» in the danger color and its screen lists the conflict.

#### Scenario: Password to type again
- **WHEN** the account asks for the password again
- **THEN** the entry reads «Escribe otra vez tu contraseña» and its screen offers «Escribir mi contraseña en Cuenta».
~~~
