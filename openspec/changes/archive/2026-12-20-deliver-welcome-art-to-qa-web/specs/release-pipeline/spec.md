## ADDED Requirements

### Requirement: Export the authorized welcome art for the workshop

La publicación web D-063 SHALL incluir exclusivamente los dos medios de Bienvenida autorizados cuando se configure el almacenamiento dedicado. La exportación SHALL validar el taller y ambos archivos antes de publicar.

#### Scenario: The two authorized pieces are available

- **WHEN** la publicación en main obtiene los dos archivos auténticos desde el namespace dedicado
- **THEN** exporta la Bienvenida v1.17 con ambos medios en el taller acordado y elimina los archivos temporales del runner

#### Scenario: The dedicated namespace is not configured

- **WHEN** el entorno protegido carece de la referencia para arte de Bienvenida
- **THEN** exporta la Bienvenida con su marca y registra la omisión sin leer KV de arte

#### Scenario: Welcome art fails validation

- **WHEN** no se descarga un archivo, la huella no coincide o el taller de exportación difiere
- **THEN** se detiene antes de migrar o publicar y se limpia la carpeta temporal
