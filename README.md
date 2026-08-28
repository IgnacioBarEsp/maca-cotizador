# MACA D'tallitos — residencia profesional

Sistema de cotizaciones y pedidos para MACA D'tallitos. La documentación de alcance, decisiones y evidencia está en [docs/residencia](docs/residencia/README.md); no contiene recetas, costos ni datos privados de la florería.

El discovery técnico y un spike Expo aislado ya produjeron evidencia web. Aún no hay arquitectura, proveedor ni aplicación de producto seleccionados o implementados; el resultado del spike está en `docs/residencia/evidence/E-004-expo-universal-sync-spike.md`.

# Repository environment

This repository contains the universal engineering environment only. Product discovery has not started,
and no product stack or architecture has been selected.

## Start here

- [Engineering operating guide](docs/engineering/README.md)
- [Bootstrap runbook](docs/engineering/RUNBOOK_BOOTSTRAP.md)
- [Manual intervention guide](docs/engineering/GUIA_MANUAL_USUARIO.md)
- [Prompt router: classify and record the route](docs/engineering/PROMPT_ROUTER_INICIO.md)
- [Prompt 00: prepare the environment](docs/engineering/PROMPT_00_BOOTSTRAP_ENTORNO.md)
- [Prompt 01: start discovery only after approval](docs/engineering/PROMPT_01_DISCOVERY_PROYECTO.md)
- [Agent instructions](AGENTS.md)

## Estado técnico actual

Hay un spike Expo aislado en `spikes/expo-universal-sync/`, con datos ficticios y sin integración externa. Su prueba web pasó; las comprobaciones físicas de Android, iPhone y navegador móvil continúan pendientes. No activa perfiles técnicos de producción ni decide proveedor, identidad, respaldo o despliegue.

El entorno sigue listo para cambios SDD cuando:

1. the constructor tests and `sync --check` pass;
2. the read-only doctor has no unexplained `FAIL`;
3. OpenSpec is installed locally at the exact locked version;
4. repository and GitHub manual gates have recorded evidence; and
5. no product-specific profile is active.

Run:

```bash
npm ci
npm run project-os:sync:check
npm run project-os:doctor
npm run debt:check
```

The doctor diagnoses. It never installs, repairs, authenticates, updates, reindexes, or starts services.
