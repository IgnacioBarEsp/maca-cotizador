## ADDED Requirements

### Requirement: Open Mi página on the web

The workshop SHALL let a florist with catalog, price and rule permission open Mi página from Más and from a bouquet record, showing in the order of v1.17 the preview action, the price controls, the five section rows with their counts and the «¿Qué puedo cambiar?» details.

#### Scenario: Open the start screen

- **WHEN** a florist chooses Mi página in Más
- **THEN** the screen shows «Vista previa», the price controls, «Ramos y precios», «Reseñas» and «Blog y redes» with «N de M visibles», «Vitrina 3D» with its opening bouquet, «Fotos de Nosotras» with «Retratos y taller · N de 7 visibles», the note «Los cambios se ven en tu página en unos minutos.» and «¿Qué puedo cambiar?»

#### Scenario: Open from a bouquet

- **WHEN** a florist chooses Mi página in a bouquet record
- **THEN** Ramos y precios opens on that bouquet

#### Scenario: Demo actions are absent

- **WHEN** the start screen or a section is shown
- **THEN** it offers no «Probar publicación», «Restablecer página» or «Restablecer apartado» action

#### Scenario: Florist without permission

- **WHEN** a session without catalog, price and rule permission or a revoked session tries to save Mi página
- **THEN** the server rejects the write and the screen keeps what was typed

### Requirement: Choose visible bouquets and authorize prices

Ramos y precios SHALL let the florist show or hide each active bouquet and publish only authorized prices, SHALL start with prices off, SHALL show one v1.17 status message for the price state, and SHALL authorize no price while a visible bouquet has an unreviewed cost.

#### Scenario: Hide a bouquet

- **WHEN** the florist hides a bouquet and saves
- **THEN** the bouquet keeps its content and the public response no longer lists it

#### Scenario: Binned or inactive bouquet

- **WHEN** a bouquet is inactive or in the Papelera
- **THEN** the public response does not list it even if it was marked visible

#### Scenario: Prices start off

- **WHEN** a workshop with visible bouquets has never shown prices
- **THEN** prices are off, the public response carries no price and the status says «Precios ocultos. Conservamos tu selección por ramo.»

#### Scenario: No visible bouquet

- **WHEN** no bouquet is visible
- **THEN** the status says «Primero elige qué ramos mostrar.»

#### Scenario: Hide prices keeps the selection

- **WHEN** the florist chooses Ocultar precios
- **THEN** the public response carries no price and the per-bouquet selection is kept for the next time prices are shown

#### Scenario: Show prices together

- **WHEN** the florist chooses Mostrar precios and every material of every visible bouquet has a reviewed cost
- **THEN** each visible bouquet stores a copy of its current price per size in cents, without its cost, the public response carries those prices and the status says «Los N ramos visibles muestran su precio.» or, with one, «El ramo visible muestra su precio.»

#### Scenario: Unreviewed cost pauses all prices

- **WHEN** the florist chooses Mostrar precios and one visible bouquet uses a material without a reviewed cost or changed after its review
- **THEN** no bouquet is authorized, the button reads «Revisar autorización» and the status says «Todos los precios están en pausa. Revisa los costos de» followed by those bouquets

#### Scenario: Some bouquets still unauthorized

- **WHEN** prices are chosen by bouquet and a visible bouquet has no authorized price
- **THEN** the status says «Precios en pausa. Falta autorizar» followed by those bouquets and the other button reads «Mostrar todos»

#### Scenario: Cost changes after authorization

- **WHEN** a cost or a pricing factor changes after a price was authorized
- **THEN** the public response keeps the authorized price, the row shows «Revisar precio» until the florist authorizes again and the status adds « K por revisar.» to «N de M con precio.»

### Requirement: Choose the 3D showcase bouquet

Vitrina 3D SHALL open with the chosen featured bouquet or, when it is hidden, binned or has no model, with the first visible bouquet that has a model, and SHALL only link prepared models from the v2 folder of the landing.

#### Scenario: Featured bouquet is hidden

- **WHEN** the featured bouquet is hidden
- **THEN** the public response names the first visible bouquet with a model as the showcase and the row says «Abre con» that bouquet

#### Scenario: Link a prepared model

- **WHEN** the florist links a model with Subir modelo 3D
- **THEN** only a path matching `assets/3d-web-v2/<slug>.glb` is saved and no file is uploaded or generated

#### Scenario: No visible bouquet with a model

- **WHEN** no visible bouquet has a model
- **THEN** the row says «Elige un ramo visible» and the landing keeps its packaged showcase

### Requirement: Publish photos, reviews and posts safely

Fotos de Nosotras, Reseñas and Blog y redes SHALL store images through the existing photo pipeline, SHALL keep hidden items without publishing them, and SHALL never publish a reference photo of a quote or an order.

#### Scenario: Renew a Nosotras photo in place

- **WHEN** the florist replaces the photo of one of the seven slots
- **THEN** the public response carries the new key for that slot and the other slots keep the packaged photos

#### Scenario: Add a review

- **WHEN** the florist adds a review capture with its description
- **THEN** the screen shows «Elige capturas con permiso y sin nombres, teléfonos ni fotos de perfil.» and the review is published only after saving

#### Scenario: Reject a reference photo

- **WHEN** a key listed in the image keys of a quote or an order is used for Mi página
- **THEN** the server rejects the write

#### Scenario: Add a social post

- **WHEN** the florist adds a post from social networks with a link outside instagram.com or facebook.com over https
- **THEN** the field names the problem and nothing is saved

#### Scenario: Empty filter

- **WHEN** the chosen filter has no visible posts
- **THEN** the list shows «Aún no hay publicaciones aquí.»

### Requirement: Serve the public page data read-only

The server SHALL expose the published workshop page as a read-only public response built field by field, with images only for keys in that response, a short cache and a per-address limit, and the landing SHALL fall back to its packaged data when the response fails.

#### Scenario: Read the public page

- **WHEN** anyone requests the public page data
- **THEN** the response lists visible bouquets with name, description, technique, photo key, model path and authorized prices, the showcase, the Nosotras keys, visible reviews and visible posts, with `Cache-Control: public, max-age=300`

#### Scenario: No private data

- **WHEN** the public response is built
- **THEN** it contains no cost, recipe, material, pricing factor, client, order, quote, account, personal field or reference photo key

#### Scenario: Unpublished image key

- **WHEN** someone requests an image whose key is not in the current public response
- **THEN** the server answers 404 without saying whether the key exists

#### Scenario: Route not configured

- **WHEN** the published workshop variable is not set
- **THEN** both public routes answer 404 and the landing shows its packaged data

#### Scenario: Too many requests

- **WHEN** one address passes 60 requests in a minute
- **THEN** the server answers 429

#### Scenario: Landing fallback

- **WHEN** the landing cannot read the public page data within 3 seconds or receives an error
- **THEN** it renders its packaged bouquets, showcase, photos, reviews and posts without a visible error
