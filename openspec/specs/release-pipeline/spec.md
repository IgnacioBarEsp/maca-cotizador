# release-pipeline Specification

## Purpose
Entregar el cotizador de forma continua y verificable: un README vigente, un despliegue de QA serializado desde main con sondas de salud y rollback automático del Worker, una compuerta que bloquea migraciones D1 destructivas sin aprobación, y Releases APK arm64 privadas, firmadas fuera del código del repositorio y verificadas (firma, 16 KB y SHA-256), que terminan en SKIP sin publicar nada cuando falta configuración.
## Requirements
### Requirement: Current repository README

The README SHALL describe the current product in Spanish and link to module evidence, local commands, SDD, CI and Releases. It SHALL exclude QA endpoints, account identifiers and private business data.

#### Scenario: A developer opens the repository
- **WHEN** a developer follows the README
- **THEN** they can find module status and the commands for each package.

### Requirement: Continuous delivery to QA

The pipeline SHALL deploy the Worker and web on a push to main that changes product files. It SHALL use the qa environment, apply remote D1 migrations and verify both the Worker health response and the web shell. If publishing or the probes fail, it SHALL attempt to restore the previously active Worker version and report failure. A job missing required secrets SHALL be skipped with a clear reason.

#### Scenario: The published Worker or page fails its probe
- **WHEN** the pipeline cannot verify the newly deployed Worker or page
- **THEN** it attempts rollback to the previously active version
- **AND** the deployment run reports failure.

#### Scenario: QA secrets are missing
- **WHEN** one or more required QA secrets are absent
- **THEN** automatic delivery remains skipped
- **AND** the log lists the missing variable names without values.

### Requirement: Signed private Android releases

A matching existing v-tag or a manual request for that tag SHALL build a signed arm64 preview release with Java 17 and Gradle. The pipeline SHALL check the signature, alignment and version, and attach the APK, SHA-256 and change notes to a private Release. It SHALL skip publishing when signing secrets are missing and SHALL refuse to overwrite an existing Release.

#### Scenario: A matching tag builds successfully
- **WHEN** an existing tag matches the application version and the signed arm64 APK passes 16 KB checks
- **THEN** the private Release contains the APK, its SHA-256 and notes with evidence links.

#### Scenario: Signing settings are missing
- **WHEN** a signing secret is absent
- **THEN** the build and publishing job is skipped with a clear reason.

### Requirement: Resolve a published production Android download

The client SHALL look up public production Android releases only on demand. It SHALL return only the canonical direct URL of the highest eligible production version with evidence from the signing workflow.

#### Scenario: Compare versions across pages
- **WHEN** a later page lists a greater numeric stable version alongside previews and drafts
- **THEN** the result selects the highest published production version and its exact arm64 APK.

#### Scenario: Block incomplete publication
- **WHEN** the highest production release lacks the expected pair of assets or matching verification metadata
- **THEN** no link is returned even if a lower version is complete.

#### Scenario: Avoid downgrades
- **WHEN** no stable production version is at least as recent as the installed version
- **THEN** the result indicates that no suitable release is available.

#### Scenario: Recover from a failed lookup
- **WHEN** a request times out or is cancelled during lookup
- **THEN** the request yields no download, a later retry can succeed and simultaneous taps share the in-flight lookup.

### Requirement: Restrict browser access for the Android release lookup

The web client policy SHALL allow the exact HTTPS path for public MACA release metadata without adding permission to connect to other GitHub paths or to load executable content.

#### Scenario: Allow pagination on the release listing
- **WHEN** the web client requests a page of the public release listing under the new policy
- **THEN** the browser permits the request while retaining existing application and identity sources.

#### Scenario: Deny unrelated connections
- **WHEN** a request targets a sibling path, another repository or an unrelated host
- **THEN** the browser refuses that connection before the request reaches the network.

### Requirement: Refresh the cached web document when headers change

The web build SHALL revise the cached entry document when its headers change even if the HTML bytes stay identical. It SHALL keep the revision deterministic and preserve unrelated assets and local user storage.

#### Scenario: Change only the document headers
- **WHEN** a new build changes only the headers
- **THEN** the cached document revision changes, other asset revisions remain stable and the header file has no precache URL.

#### Scenario: Restore the previous connection policy
- **WHEN** the browser installs an update and then installs a rollback to the previous headers
- **THEN** after each reload the cached document enforces the corresponding policy offline and previously stored local state is preserved.

### Requirement: Isolate Metro transformations by installation and public configuration

The build SHALL keep the Expo cache prefix and distinguish the selected variant, installation and all public Expo environment inputs without exposing their values in the cache version.

#### Scenario: Change access with a shared cache
- **WHEN** a restricted build follows one allowing guest access in the same temporary directory
- **THEN** the second application uses its own policy without clearing the previous cache.

#### Scenario: Change installation or restore an earlier build
- **WHEN** an installation, public input or variant changes and the original configuration is restored
- **THEN** the new configuration uses a separate cache identity and the original recovers the same identity regardless of key order or unrelated private variables.

### Requirement: Preserve configuration dependencies in isolated browser walkthroughs

The temporary browser harness SHALL include the local files needed by its Metro and Babel configurations and exclude private build selection from the temporary export.

#### Scenario: Build a route lab
- **WHEN** a browser walkthrough prepares its isolated project
- **THEN** its bundler resolves both local configuration helpers and the entry walkthroughs run with their own test inputs.

#### Scenario: Detect an incomplete copy
- **WHEN** a configuration references a required helper absent from the temporary file set
- **THEN** the automatic regression check identifies the missing dependency without requiring a browser.

### Requirement: Publicar la recuperación antes de elevar el transporte

El flujo de producción SHALL publicar primero Actualizar con transporte 4 y las escrituras de presentaciones temporalmente detenidas.

#### Scenario: Aplicar la pausa durante la recuperación

- **WHEN** el taller usa la publicación previa al corte y llega un intento de guardar una presentación nueva
- **THEN** el servidor mantiene la operación recuperable y deja pasar las escrituras legadas. La publicación conserva una versión anterior de transporte 4 como destino de reversión.

### Requirement: Activación compatible y reversión de presentaciones

La entrega SHALL publicar la app y el Worker compatibles con el contrato de presentaciones. El mecanismo de reversión SHALL conservar un lector que entienda todas las presentaciones persistidas.

#### Scenario: Prueba previa

- **WHEN** se prepara la publicación de presentaciones
- **THEN** se comprueban el cliente anterior, el actual, la cola pendiente, la copia y restauración de ensayo, y los recorridos Edge PC y WebKit móvil.

### Requirement: Activate compatible order writes only after the exact paused reader

La publicación del taller SHALL distinguir preparación p6 en pausa, activación explícita y publicación posterior activa. La reversión SHALL conservar un lector p6 que interprete las escrituras vigentes y SHALL dejar Presentaciones activa.

#### Scenario: Prepare the compatible order reader

- **WHEN** se publica la fase de preparación desde el taller vigente
- **THEN** la API y la web cargan p6 con las escrituras nuevas de pedidos pausadas y Presentaciones activa

#### Scenario: Activate against the exact paused reader

- **WHEN** se autoriza la activación y coinciden la versión exacta en servicio, su revisión de pedidos, su estado en pausa y el commit de origen del candidato
- **THEN** la nueva versión habilita las escrituras acordadas y la sonda verifica su Worker y exportación web exactos y el estado activo de Pedidos y Presentaciones

#### Scenario: Refuse an incompatible prior deployment

- **WHEN** el marcador, estado o ID de la versión previa falta, difiere o aparece repetido
- **THEN** el flujo se detiene antes de migrar o publicar

#### Scenario: Preserve the active contract after the cut

- **WHEN** ocurre una publicación habitual tras la activación
- **THEN** el flujo exige el escritor p6 activo previo y conserva Presentaciones y el contrato de pedidos activos

#### Scenario: Return to a compatible order reader

- **WHEN** la sonda del escritor falla
- **THEN** si falla la primera activación, se recupera el lector p6 exacto en pausa. Si falla una publicación habitual sin cambios de contrato, se recupera el escritor p6 activo anterior comprobado. Ambos conservan Presentaciones activa

#### Scenario: Refuse the retired presentation cut during p6

- **WHEN** se solicita usar las antiguas fases de corte de Presentaciones con el flujo que exporta p6
- **THEN** el flujo las rechaza antes de migrar o publicar y conserva los estados vigentes de Pedidos, Presentaciones y Seguimiento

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

### Requirement: Prepare and activate the compatible workshop p7 reader

El taller SHALL verificar la versión y el SHA exactos del lector p7 antes de activar escrituras nuevas. El corte SHALL conservar Pedidos y Presentaciones activos y la capacidad de revertir a un lector que entienda los registros ya publicados.

#### Scenario: Upgrade a valid p6 queue

- **WHEN** se actualiza un dispositivo p6, conserva su cola y negocia un sobre p7
- **THEN** mantiene identidad, época y revisión de operaciones válidas y recupera sus acuses sin duplicar su efecto

#### Scenario: Pause new workshop writers

- **WHEN** se publica la fase preparatoria p7 del taller
- **THEN** el lector entiende los registros de las capacidades acordadas, las escrituras nuevas quedan pausadas y Pedidos y Presentaciones siguen activos

#### Scenario: Activate only the exact compatible reader

- **WHEN** se activa un contrato tras verificar que la versión y el SHA del lector p7 preparado coinciden
- **THEN** se publica el escritor previsto con sondas de Worker y web exactas y se conserva reversión compatible

#### Scenario: Recover after the first new records

- **WHEN** falla la sonda de una publicación con registros p7 ya escritos
- **THEN** se recupera solo un lector verificado que los entienda y conserve el estado vigente de los contratos activos

### Requirement: Stage the client profile membership writer independently

Production SHALL publish a reader that understands reversible client links before allowing new mutations. The activation SHALL check the previously deployed reader at the same release, and a compatible paused reader SHALL remain available for recovery after new links exist.

#### Scenario: Prepare and activate the exact client profile reader

- **WHEN** the operator prepares and then activates the same released workshop revision
- **THEN** the preparation confirms that only client link mutations are paused, and activation proceeds only from the verified compatible paused reader

#### Scenario: Recover or update after client links exist

- **WHEN** a release is updated or must return to a previous Worker after activation
- **THEN** the workshop keeps a verified compatible reader, preserves the link records and frozen customer history, and preserves the other active workshop flows
