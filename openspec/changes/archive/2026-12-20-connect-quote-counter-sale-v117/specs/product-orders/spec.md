## ADDED Requirements

### Requirement: Venta en mostrador desde cotización web v1.17

El taller SHALL registrar una venta de mostrador desde una cotización propia vigente en borrador, incluir el cobro completo y conservar su historial y revisión.

#### Scenario: Cobra y entrega en mostrador

- **WHEN** una persona con permiso confirma «Sí, cobrar y entregar» desde un borrador elegible
- **THEN** se registra un pedido Recogido de saldo cero y un único pago por el total. Se guarda el folio, el comprobante y el consumo de existencias.

#### Scenario: Cobra y prepara para recoger

- **WHEN** confirma «No, cobrar y dejar listo»
- **THEN** el pedido aparece en Agenda como Listo, con saldo cero y las existencias según la política del taller.

#### Scenario: Repite una confirmación interrumpida

- **WHEN** repite el mismo intento por falta de confirmación
- **THEN** obtiene el mismo pedido y pago. Un borrador de plataforma, con apartado vigente o cambio incompatible se mantiene sin modificaciones.

#### Scenario: Deshace una venta recién registrada

- **WHEN** usa Deshacer con la revisión vigente desde su aviso accesible
- **THEN** la cotización vuelve a su borrador y folio previo, el pedido queda cancelado, el pago anulado y se recuperan las existencias. El foco vuelve al menú de origen.
