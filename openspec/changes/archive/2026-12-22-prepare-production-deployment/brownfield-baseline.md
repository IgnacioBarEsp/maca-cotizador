# Base del cambio

Base: `34edca9` (`origin/main`, 11 dic 2026).

- Solo existía QA: `deploy-qa.yml` publica en cada push a `main` y `release-apk.yml` firma el APK de vista previa como `com.residencia.maca`. No había flujo ni entorno de producción.
- El allowlist se editaba a mano en D1; quitar una cuenta no revocaba sus dispositivos.
- La app estaba en 0.5.0 y la etiqueta `v0.5.0` ya existe en otro commit.
- El respaldo diario (`respaldo.mjs`) escribe `respaldo/estado` en KV; nadie avisaba si fallaba.
- Ramas de trabajo previas: `nube/65-deploy-prod` (2dd068b, b4e84f9, 17af3da) y `nube/65-paquete-qa` (6f71c69), ya juntas en `nube/65-deploy-prod`.
