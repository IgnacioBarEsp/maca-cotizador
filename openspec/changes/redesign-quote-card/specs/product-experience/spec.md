## ADDED Requirements

### Requirement: Quote card on the base system

The quote card SHALL be built from the base design system with the external design lead's chosen variant (P-51): a back bar with the quote's state and a «⋮» button named «Acciones de la cotización» when the florist has actions, the client's document, and an action footer with the price, «Anticipo $X» and a single filled button. The document SHALL show the bouquet photo at 4:5 when there is one and SHALL reserve no space and give no instruction when there is none, followed by the bouquet name, its description, «Para: …», the price, «Anticipo para apartar (N %): $X», «Válida hasta el …» and the shop's name with the bow. The document SHALL always render on Day paper, also when the app renders in Night. Sharing SHALL leave the quote «Por responder» with a 5 s «Deshacer», and the card SHALL never say that the message went out. Cancelling SHALL ask for confirmation. Until lote 7 the card SHALL render in Day; it SHALL NOT write colors, radii or fonts by hand.

#### Scenario: Ready to send
- **WHEN** a draft with a client and a price opens its card
- **THEN** the title says «Lista para enviar», the document shows the price, deposit and validity, and the footer shows the price, «Anticipo $X» and «Compartir».

#### Scenario: Shared
- **WHEN** the florist shares the card or marks it sent from «⋮»
- **THEN** the title says «Por responder», the footer offers «Ya aceptó», and «No le interesó», «No la mandé» and «Cancelar cotización» wait in «⋮».

#### Scenario: Without a photo
- **WHEN** the bouquet has no photo
- **THEN** the document starts with the bouquet name, with no empty box and no «Agrega una foto».

#### Scenario: Day paper in Night
- **WHEN** a QA build opens the card with `?tema=noche`
- **THEN** the screen renders in Night, the document renders in Day and a band says the image is always exported on light paper.

#### Scenario: Large text
- **WHEN** the card is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and «⋮» stays at least 8 px from the title.
