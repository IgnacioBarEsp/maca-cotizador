## Why
MACA necesita un camino de producción separado de QA, manual y reversible, antes del traspaso ([#65](https://github.com/IgnacioBarEsp/maca-cotizador/issues/65)). La segunda revisión del Orquestador (0 Blocker, 5 Major, 9 Minor) encontró huecos en la baja de cuentas, en la separación de QA, en el APK, en el aviso de respaldo y en la primera etiqueta; este change los cierra junto con el paquete de pruebas aparte.

## What Changes
- Flujos manuales `deploy-produccion.yml` y `apk-produccion.yml`, solo desde `main`, con `confirmar=produccion` y el entorno `produccion`.
- Separación de QA obligatoria: cada referencia de QA debe existir; IDs y nombres se normalizan, la URL se compara por origen y el APK compara la huella SHA-256 del certificado de firma, no el texto del almacén.
- `produccion.mjs`: el alta registra una administradora activa en `accounts` y habilita su acceso en el allowlist. La baja retira ese acceso y borra la ficha personal, conserva los dispositivos según D-054 y protege a la última administradora salvo confirmación explícita.
- Vigilante del respaldo con un token que solo lee KV y avisos de texto fijo; busca el issue de aviso en todas las páginas.
- Compuerta de migraciones: también detecta `UPDATE` con espacios alrededor del punto y `ON CONFLICT ... DO UPDATE`; la exportación web se revisa antes de tocar D1.
- APK: el resultado de `sdkmanager` se conserva con `pipefail`; una etiqueta `produccion-vX.Y.Z` que ya existe en otro commit detiene el flujo.
- Tercera revisión (0 Blocker, 4 Major, 10 Minor): la llave web de Firebase se compara con QA y con el proyecto del Worker; cada huella de QA sale del mismo lugar que la usa (entorno `qa` o repositorio); el subdominio `workers.dev` se comprueba antes de migrar D1; el aviso tiene marca fija y se puede probar antes de encenderlo; la banda PRUEBAS pasa a 5.0:1.
- La app pasa a 0.6.0 (la etiqueta `v0.5.0` ya existe en otro commit) y el APK de pruebas usa `com.residencia.maca.qa` («MACA pruebas»).

## Capabilities
### Modified Capabilities
- `release-pipeline`: despliegue manual a producción, APK de producción, vigilancia del respaldo, gestión del allowlist y paquete de pruebas aparte.

## Impact
Superficies: documentation, infra-deploy, auth-security, data-migration-sync y ui. `backend-api` no cambia: el Worker y su protocolo son los mismos; solo cambia cómo se configura y publica. Archivos: `.github/workflows/`, `product/server/scripts/produccion*.mjs`, `product/server/package.json`, `product/app/app.json`, `product/app/package*.json`, `product/app/src/ui/HelpScreen.tsx` y los archivos del paquete de pruebas. Sin dependencias nuevas de npm. No objetivos: desplegar, crear secretos, entornos o recursos en Cloudflare o Firebase, y abrir el PR. Riesgos y reversa en [design.md](design.md).
