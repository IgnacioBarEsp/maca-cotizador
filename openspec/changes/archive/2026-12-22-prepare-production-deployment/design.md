## Context
Producción vive en la cuenta de Cloudflare de MACA y QA en la de desarrollo. El riesgo principal es que un secreto mal copiado haga que producción apunte a QA, o al revés. La segunda revisión del Orquestador pidió que esa comparación no dependa de cómo se escriben los valores.

## Goals / Non-Goals
- Goals: un despliegue manual, verificable y reversible; separación de QA que no se pueda saltar; operaciones de cuentas que no queden a medias.
- Non-Goals: desplegar, crear recursos o secretos, cambiar el Worker o su protocolo.

## Decisions
- **Huellas de QA en un job del entorno `qa`.** Los valores de QA nunca salen de ese entorno: el job publica solo su SHA-256 después de normalizarlos (IDs y nombres sin espacios y en minúsculas, URL reducida a su origen, llave web tal cual). Si falta una referencia, falla y nombra la variable.
- **Certificado, no almacén.** `huella-firma` lee el almacén con `keytool -storepass:env` y devuelve la huella SHA-256 del certificado. El mismo certificado en otro archivo o con otra contraseña se detecta.
- **Alta y baja de cuentas.** Cada comando envía una sola escritura de Wrangler. El alta crea o actualiza la administradora activa en `accounts` con la hora de la decisión y añade el `uid` al allowlist. La baja borra primero el acceso con la condición de que quede otra administradora (salvo `--ultima-admin si`) y después borra la ficha únicamente si el acceso ya se retiró. Si solo queda la ficha, repetir la baja la elimina. Los dispositivos conservan su estado de revocación (D-054). Los dispositivos vigentes pueden recuperar acceso si vuelve su cuenta.
- **Avisos de texto fijo.** `backupAlert` solo arma mensajes de una lista fija con un identificador validado (`AAAA-MM-DD` o `mensual-AAAA-MM`) y una fecha ISO estricta. El flujo vuelve a filtrar el mensaje antes de escribir en el issue.
- **Token de solo lectura.** El vigilante usa `PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV` y una configuración mínima (nombre, cuenta y KV).
- **0.6.0.** Se sube la versión en vez de mover `v0.5.0`, que ya apunta a otro commit.
- **Paquete de pruebas.** `release-apk.yml` firma `com.residencia.maca.qa`; por eso el primer APK de pruebas se instala aparte y no como actualización.

- **Cada huella del mismo lugar que la usa.** El despliegue toma las de QA del entorno `qa`, como `deploy-qa.yml`. El APK toma la URL y la llave web de los secretos del repositorio (job sin entorno), como el job `build` de `release-apk.yml`, y la huella del certificado del entorno `qa`, como su job de firma.
- **Llave de Firebase frente a QA y al Worker.** `revisar-firebase` falla si la llave de producción es la de QA o si Firebase dice que es de otro proyecto que `PROD_FIREBASE_PROJECT_ID`. Consulta `GET identitytoolkit.googleapis.com/v1/projects?key=…` con el origen de producción como `Referer`.
- **Subdominio antes de D1.** `revisar-subdominio` lee `GET /accounts/{id}/workers/subdomain` con el token de despliegue y exige que el origen sea `<Worker>.<subdominio>.workers.dev`, antes de revisar y aplicar migraciones.
- **Aviso con marca fija.** El issue real lleva `<!-- maca-aviso-respaldo-produccion -->` y se busca por esa marca. `probar_aviso` abre y cierra un issue de prueba con otra marca, sin entorno ni secretos, antes de encender `PRODUCCION_ACTIVA`.

## Risks / Trade-offs
- La llave web de Firebase podría estar restringida por paquete (inferido que no): se confirma al iniciar sesión en «MACA pruebas» (guía 07, 2.4).
- `actionlint` y `shellcheck` no se pudieron instalar: los pasos se revisaron con `bash -n` y pruebas de texto (SKIP no cuenta como PASS).

## Known Limits
- Que Identity Toolkit devuelva `projectId` a una llamada con solo la llave web es inferido de la referencia de Google; si no lo devuelve, `revisar-firebase` falla con un mensaje fijo y la guía 07 explica la comprobación a mano. No se probó contra Google.
- Que el token de despliegue pueda leer el subdominio sale de la referencia de Cloudflare (Workers Scripts Write lo permite); no se probó contra Cloudflare.
- Las respuestas de Google y Cloudflare se simulan en las pruebas; ningún flujo se ha ejecutado.
- El generador de los íconos de prueba (Python con Pillow) no está en el repositorio; los PNG sí, y su contraste tiene prueba.
- Los demás Minor de la segunda revisión (4) y de la tercera (6) quedan como límites conocidos, por decisión del Orquestador: no se corrigen en este change. Su lista está en las revisiones del Orquestador.

- Con el repositorio público (D-060), la Release en borrador es una decisión de la rama `nube/produccion-piloto`: conserva lo que hacía la Release en el repositorio privado (solo la ven quienes escriben). Que un borrador no cree su etiqueta hasta publicarse y que `GITHUB_TOKEN` con `contents: write` lo vea con `gh release view` sale de la documentación de GitHub; no se probó contra GitHub.
- El APK sin firmar pasa de un job a otro como artefacto **cifrado** (revisión de Codex del 14): un job del entorno exporta el certificado público de firma (`keytool -exportcert`), la compilación cifra con `openssl cms -encrypt -aes256` para ese certificado y borra el APK en claro, y solo el job de firma descifra con la llave privada del almacén, que va por tubería y no se escribe en disco. Firmar en el mismo job evitaría el artefacto, pero metería los secretos de firma en el job que corre los scripts del repositorio; no se hace. Límites: el almacén debe tener una sola llave con la contraseña del almacén (así lo crea la guía); los almacenes de JDK antiguos se leen con `-legacy` como segundo intento; el certificado exportado es público y viaja como artefacto. Los dos artefactos los borra un job aparte, `limpiar-artefactos` (CX-65R4): espera a todos los jobs, corre siempre (`if: always()`), también si la compilación falla y la firma ni arranca, y no tiene entorno, código ni secretos, solo `actions: write`; el job de firma ya no tiene ese permiso. Si la corrida se cancela antes de que arranque, caducan en 1 día, ya cifrados. Que `actions: write` baste para borrar el artefacto de la propia corrida sale de la documentación de GitHub; no se probó. Un almacén con varias llaves hace fallar el descifrado (se usa la primera llave, no la del alias): falla cerrado. CMS EnvelopedData da confidencialidad, no integridad; basta porque solo los jobs de la corrida suben artefactos.
- El respaldo se comprueba antes de migrar con `respaldo-antes-de-migrar` (revisión de Codex del 14): con migraciones pendientes exige `ok` de menos de 26 h (el cron corre cada 24 h; 2 h de holgura). En el primer despliegue pasa solo si todas las migraciones locales están pendientes **y** el esquema real está vacío (`sqlite_master` sin tablas, vistas, índices ni disparadores propios; se ignoran `sqlite_*`, `_cf_*` y `d1_migrations`), porque no puede haber respaldo de una base vacía y la lista de pendientes solo mira `d1_migrations` (un SQL de respaldo no lo trae). Imprime solo el número de objetos, no sus nombres, porque el resumen es público. El primer despliegue se evalúa **antes** de «sin pendientes» (CX-65R4): una base con todas las migraciones aplicadas no es nueva y falla. El límite de 26 h es exclusivo y se compara en milisegundos: 26 h exactas ya es una copia vieja. El cron del respaldo no se coordina con el despliegue; en su lugar, el Workflow guarda al empezar cuántas migraciones tiene D1 (`d1_migrations`: cuenta y última) y lo compara al final: si cambió, la copia queda sin manifiesto y en `error`, porque sus páginas pueden mezclar filas de dos esquemas. Lanzarla a mano después de migrar la repone. La consulta se probó con D1 local; que D1 remota deje leer `sqlite_master` sale de su documentación, no se probó contra Cloudflare. Lo que imprime Wrangler al listar pendientes se interpreta con el mismo analizador de `revisar-migraciones`; no se probó contra Cloudflare.

## Migration Plan
1. Fusionar el PR. 2. Ignacio crea el entorno `produccion` y sus secretos (guía 07, 2.3). 3. Etiqueta `v0.6.0` en el commit de `main`. 4. `deploy-produccion.yml` y luego `apk-produccion.yml`.
Reversa: el flujo intenta `wrangler rollback` si falla la verificación; las migraciones destructivas necesitan aprobación; el PR se revierte sin migración de datos.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-20](../../../../docs/residencia/ux/11-galeria.md#pantallas) variante A, la de nube: fondo oscuro con banda «PRUEBAS». Ronda 1 con tres variantes en una pantalla de inicio de 360 × 800, a 64 px, con fondo oscuro y claro; la crítica externa (subagente Haiku) eligió A. |
| Huecos y distancia | El ícono ocupa la misma cuadrícula del lanzador; la banda va abajo y deja libre el logo. |
| Alcance de los patrones | Solo el ícono de la variante de pruebas (`assets/qa`); producción no cambia. |
| Símbolos | El tono oscuro de todo el ícono dice «otra app». Se descartó la cinta diagonal, que se lee como «prohibido», y el gris, que se lee como app desactivada. |
| Familia | Mismo logo dorado y la misma tipografía de MACA; el naranja de la banda es el del aviso de la casa. |

Regla que se rompe: ninguna. Minor: «PRUEBAS» apenas se lee a 64 px; el nombre del lanzador, «MACA pruebas», lo completa.
