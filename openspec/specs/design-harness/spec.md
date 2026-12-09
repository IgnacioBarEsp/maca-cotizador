# design-harness Specification

## Purpose

The design harness measures the noise of each screen against the six S21 screens that Ignacio chose as the vara, so that a screen that passes the cold-open test while being noise is caught as a signal before it is shown to him, and the archive gate asks new UI changes to record that measure.

## Requirements
### Requirement: Measured noise against the vara

The design harness SHALL measure the noise of a screen at 360 × 800, without scrolling and without the bottom tab bar, in five measures: perceived type styles (font family and weight in four size bands), divider lines, actions, text blocks and headings (the screen title and the section headings). It SHALL compare each measure with a threshold calibrated on the six vara screens that Ignacio chose on 9 Dec 2026 (Ayuda, Preferencias, Calcular porcentaje, Precios y descuentos, Clientes and the client file): the highest value of each measure among them. A screen over the threshold in two measures or more SHALL be reported as FALLA (noisy), and any other as PASA. The result SHALL be a signal, not a gate: the command SHALL exit successfully with either verdict. Without a browser, or on a blank page with no texts and no actions, the measure SHALL be SKIP with a distinct exit code, never PASA. When a walk includes all six vara screens and their measures no longer match the versioned threshold, the command SHALL warn that the vara changed.

#### Scenario: The order detail is noisy
- **WHEN** the order detail at rest measures 6 styles, 8 lines, 8 actions, 19 texts and 3 headings
- **THEN** it is over the threshold of 5, 4, 11, 21 and 1 in three measures
- **AND** the verdict is FALLA.

#### Scenario: The client file passes
- **WHEN** the client file measures 4 styles, 0 lines, 11 actions, 21 texts and 1 heading
- **THEN** no measure is over the threshold and the verdict is PASA.

#### Scenario: A blank page is not a pass
- **WHEN** the measured page has no texts and no actions
- **THEN** the verdict is SKIP and the command does not exit as a success.

#### Scenario: The vara changed
- **WHEN** a walk includes the six vara screens and one of them now measures more than the versioned threshold
- **THEN** the report shows the measured vara and warns that the threshold must be recalibrated.

### Requirement: The design protocol and the archive gate ask for the vara

Protocol 08 SHALL measure the element budget with the vara, SHALL state that the cold-open test is not enough for a screen that shows its own data, and SHALL include a «Vara (ruido medido)» row in the step 5 self-audit. The archive gate SHALL refuse a change with the `ui` surface created on or after 10 Dec 2026, or without a real calendar creation date, unless its evidence records a «Vara» row in the self-audit table with its five measures and PASA, or FALLA and «aceptado por Ignacio». A mention of the vara in prose SHALL NOT count as the row. Changes created before that date SHALL keep the previous rule.

#### Scenario: A new UI change without the vara
- **WHEN** a change with the `ui` surface created on 10 Dec 2026 records the cold-open and first-glance rows but no «Vara» row
- **THEN** the archive gate refuses it and names the vara.

#### Scenario: An accepted noisy screen
- **WHEN** the evidence table records «| Vara (ruido medido) | FALLA, aceptado por Ignacio: estilos 6, líneas 8, acciones 8, textos 19, títulos 3 |»
- **THEN** the archive gate accepts that row.

#### Scenario: The vara only in prose
- **WHEN** a new change with the `ui` surface mentions the vara in a paragraph but has no «Vara» row with five measures in the table
- **THEN** the archive gate refuses it.

#### Scenario: A change already in progress
- **WHEN** a change with the `ui` surface was created on 9 Dec 2026 and its evidence has no «Vara» row
- **THEN** the archive gate applies only the cold-open and first-glance rows.

