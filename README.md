# MACA D'tallitos — residencia profesional

Sistema de cotizaciones y pedidos para MACA D'tallitos. La documentación de alcance, decisiones, guías vigentes y evidencia está en [docs/residencia](docs/residencia/README.md); no contiene recetas, costos ni datos privados de la florería.

El discovery técnico y un spike Expo aislado ya produjeron evidencia web y física acotada ([E-004](docs/residencia/evidence/E-004-expo-universal-sync-spike.md) y [E-006](docs/residencia/evidence/E-006-physical-expo-platform-validation.md)). La arquitectura de producción está **aprobada** en el [ADR-001](docs/residencia/08-architecture-decision.md) desde el 3 de octubre de 2026, con micro-spikes en [E-009](docs/residencia/evidence/E-009-production-architecture-spikes.md). Aún no hay aplicación de producto.

# Project operating environment

This repository contains the universal engineering environment plus completed product discovery and
isolated technical spikes. Product implementation has not started. The production architecture is approved
in ADR-001 (2026-10-03); no production provider is active yet.

## Engineering environment

- [Engineering operating guide](docs/engineering/README.md)
- [Bootstrap runbook](docs/engineering/RUNBOOK_BOOTSTRAP.md)
- [Manual intervention guide](docs/engineering/GUIA_MANUAL_USUARIO.md)
- [Prompt router: classify and record the route](docs/engineering/PROMPT_ROUTER_INICIO.md)
- [Prompt 00: prepare the environment](docs/engineering/PROMPT_00_BOOTSTRAP_ENTORNO.md)
- [Prompt 01: discovery procedure (already completed for the current architecture question)](docs/engineering/PROMPT_01_DISCOVERY_PROYECTO.md)
- [Agent instructions](AGENTS.md)

## Estado técnico actual

Hay un spike Expo aislado en `spikes/expo-universal-sync/`, con datos ficticios y sin integración externa. La prueba web y el protocolo físico del 30 de agosto pasaron en Galaxy S21 con Android 15 e iPhone 16 Pro con iOS 26.6.1, tanto en Expo Go como en Chrome/Safari. Expo Go y Chrome eran la última versión de tienda descargada ese día, aunque no se conservó su número de compilación exacto; esa limitación de reproducibilidad está registrada en E-006. No activa perfiles técnicos de producción ni decide proveedor, identidad, respaldo o despliegue.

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
