# release-pipeline Specification

## Purpose
Entregar el cotizador de forma continua y verificable: un README vigente, un despliegue serializado del entorno «qa» (la producción del taller, D-063), a mano y desde main, con sondas de salud y rollback automático del Worker, una compuerta que bloquea migraciones D1 destructivas sin aprobación, y Releases APK arm64 visibles solo para quien puede escribir en el repositorio, firmadas fuera del código del repositorio y verificadas (firma, 16 KB y SHA-256), que fallan sin publicar nada cuando falta configuración.
## Requirements
### Requirement: Current repository README

The README SHALL describe the current product in Spanish and link to module evidence, local commands, SDD, CI and Releases. It SHALL exclude QA endpoints, account identifiers and private business data.

#### Scenario: A developer opens the repository
- **WHEN** a developer follows the README
- **THEN** they can find module status and the commands for each package.

### Requirement: Continuous delivery to QA

The pipeline SHALL deploy the Worker and web only on a manual run from main, never on a push (D-063). It SHALL use the qa environment, apply remote D1 migrations and verify both the Worker health response and the web shell. If publishing or the probes fail, it SHALL attempt to restore the previously active Worker version and report failure. A job missing required secrets SHALL be skipped with a clear reason, except when only the workshop ID or the public backup key is missing or not valid: then the run SHALL fail, so the workshop is never published without its isolated entry or its encrypted copies.

#### Scenario: The published Worker or page fails its probe
- **WHEN** the pipeline cannot verify the newly deployed Worker or page
- **THEN** it attempts rollback to the previously active version
- **AND** the deployment run reports failure.

#### Scenario: QA secrets are missing
- **WHEN** one or more required QA secrets are absent
- **THEN** the delivery is skipped and nothing is published
- **AND** the log lists the missing variable names without values.

#### Scenario: The workshop ID or the backup key is missing
- **WHEN** every other secret is present and the workshop ID or the public backup key is not
- **THEN** the run fails with an error that names it, and nothing is published.

### Requirement: Signed private Android releases

A matching existing v-tag or a manual request for that tag SHALL build a signed arm64 preview release with Java 17 and Gradle. The pipeline SHALL check the signature, alignment and version, and attach the APK, SHA-256 and change notes to a Release that only repository writers can see: a prerelease in a private repository, or a draft prerelease in a public one. A public repository SHALL NOT stop the build. The unsigned APK SHALL travel between jobs only encrypted to the environment's signing certificate, and only the signing job SHALL decrypt it. It SHALL fail when build configuration or signing secrets are missing and SHALL refuse to overwrite an existing Release.

#### Scenario: A matching tag builds successfully
- **WHEN** an existing tag matches the application version and the signed arm64 APK passes 16 KB checks
- **THEN** the Release contains the APK, its SHA-256 and notes with evidence links.

#### Scenario: The repository is public
- **WHEN** the preview APK is published from a public repository
- **THEN** the Release is created as a draft prerelease and the summary says it is a draft.
- **AND** no artifact holds a readable APK: the unsigned APK is uploaded encrypted to the signing certificate.
- **AND** a separate cleanup job deletes the encrypted APK and certificate artifacts when the run ends, even if the build fails and signing never starts.

#### Scenario: Signing settings are missing
- **WHEN** a signing secret or a public build value is absent
- **THEN** the run fails with an error that names what is missing, and nothing is built or published.

#### Scenario: Someone downloads the intermediate artifact
- **WHEN** a person without the signing key downloads the encrypted APK artifact
- **THEN** they cannot decrypt it, and decrypting with another key fails.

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

### Requirement: Manual production deployment

The production deployment SHALL run only on a manual request from main with the confirmation text and the produccion environment. It SHALL check that the account's workers.dev subdomain serves the production origin and check the web export before touching D1, require a backup recorded as ok within the last 26 hours before applying any pending migration (or, on a first deployment, a database with no applied migration and no table, view, index or trigger of its own), apply migrations through the destructive-change gate, verify health and the web shell, and attempt rollback when verification fails.

#### Scenario: The web export is incomplete
- **WHEN** the export lacks the app root or its linked JavaScript bundle
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: The account has no workers.dev subdomain
- **WHEN** Cloudflare reports no subdomain for the production account, or the origin is not the Worker on it
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: Migrations are pending and the last good backup is old
- **WHEN** a migration is pending and the backup state is not ok, is unreadable, or is 26 hours old or older, measured to the millisecond
- **THEN** the deployment fails before any D1 migration runs and says to run the backup by hand first.

#### Scenario: A first deployment finds applied migrations
- **WHEN** the deployment is marked as the first one and the database already has some migration applied, including all of them with none pending
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: A first deployment finds tables without a migration record
- **WHEN** the deployment is marked as the first one, every migration is pending, and the real schema has a table, view, index or trigger, or cannot be read
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: The daily backup runs while the deployment migrates
- **WHEN** a migration is applied between the start and the end of a daily or monthly backup copy
- **THEN** that copy gets no manifest and the backup state is never recorded as ok for it.

#### Scenario: A migration changes existing rows
- **WHEN** a migration contains UPDATE with spaces around the dot or ON CONFLICT DO UPDATE without approval
- **THEN** the gate reports it as destructive and the deployment stops.

### Requirement: Required QA separation

Every production deployment and production APK SHALL compare its configuration with QA references that are all required. Each QA reference SHALL be read from the same place QA uses it: the qa environment for the deployment and the APK signing certificate, and repository secrets for the values the QA APK is built with. Identifiers SHALL be compared after trimming and lowercasing, URLs by origin, and signing keys by the SHA-256 fingerprint of the certificate. The production Firebase web key SHALL differ from QA's and belong to the Worker's Firebase project.

#### Scenario: A QA reference is missing
- **WHEN** any QA reference is absent
- **THEN** the run fails and names the missing variable without its value.

#### Scenario: The Firebase web key belongs to another project
- **WHEN** Firebase reports a project for the production web key other than the Worker's project
- **THEN** the run fails without printing the key.

#### Scenario: Production signs with the QA certificate
- **WHEN** the production keystore holds the same certificate as QA, even in another file or with another password
- **THEN** the APK run fails before building.

### Requirement: Production APK release

The production APK SHALL be built only for a vX.Y.Z tag that matches the app version and points to the tested main commit. An existing production tag on another commit SHALL stop the run. Android SDK installation failures SHALL fail the step. The unsigned APK SHALL travel between jobs only encrypted to the production signing certificate.

#### Scenario: The production tag already exists elsewhere
- **WHEN** produccion-vX.Y.Z already points to a different commit
- **THEN** the run fails before building and again before publishing.

#### Scenario: The repository is public
- **WHEN** the production APK is published from a public repository
- **THEN** the Release is created as a draft that only repository writers can see, and the summary says so.
- **AND** no artifact holds a readable APK: the unsigned APK is uploaded encrypted to the signing certificate.
- **AND** a separate cleanup job deletes the encrypted APK and certificate artifacts when the run ends, even if the build fails and signing never starts.

### Requirement: Backup watcher

The backup watcher SHALL read KV with a read-only token and SHALL write only fixed messages with a validated backup identifier and date to the alert issue. It SHALL find the open alert issue across all pages by a fixed marker in its body. A manual test SHALL open and close a separate test issue without reading the workshop's data, so the alert can be tried before it is turned on.

#### Scenario: The stored state carries free text
- **WHEN** respaldo/estado holds an unknown status, an invalid identifier or an invalid date
- **THEN** the issue receives a fixed message that does not copy the stored text.

#### Scenario: Someone renames the alert issue
- **WHEN** the open alert issue has a different title
- **THEN** the watcher still finds it by its marker and comments on it instead of opening another.

### Requirement: Allowlist removal and addition

Adding an account SHALL upsert its active administrator profile with the current decision time and add the UID to the allowlist in one operation. Removing an account SHALL delete its allowlist entry and its personal profile in one operation, preserve device records and their revocation state, and refuse to remove the last administrator unless the operator explicitly supplies `--ultima-admin si`.

#### Scenario: The first administrator already requested access
- **WHEN** the operator adds a UID with a pending account profile and a device that was retained
- **THEN** the account enters the allowlist and its profile becomes an active administrator with the current decision time.

#### Scenario: The operator tries to remove the last administrator
- **WHEN** the operator confirms removal of the last administrator without `--ultima-admin si`
- **THEN** the command fails and preserves both the allowlist entry and the personal profile.

#### Scenario: An account already lost access
- **WHEN** the operator confirms removal of a UID that still has a profile but is absent from the allowlist
- **THEN** the command deletes the remaining profile and preserves all device revocation states.

### Requirement: Separate test app package

The QA preview APK SHALL use the package com.residencia.maca.qa with its own name and icon, so it installs beside the production app.

#### Scenario: The first QA build after the change
- **WHEN** a tester installs the new QA APK
- **THEN** it appears as a separate app that starts empty
- **AND** the old app must be synced before it is removed.

