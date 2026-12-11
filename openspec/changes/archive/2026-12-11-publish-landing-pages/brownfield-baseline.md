# Base del cambio

Base local: 52a211b en `sdd/issue-230-publish-landing`. Ya contiene `_headers`, robots, sitemap, 404, JSON-LD y OG. El contenido y los recursos privados no forman parte de este change.

El orquestador informó despliegue fb70689d en https://maca-floreria.pages.dev (9 dic, 23:38): CSP, HSTS, nosniff, Referrer-Policy y Permissions-Policy presentes; `/no-existe` devuelve 404, robots funciona y GLB usa `model/gltf-binary`. La misma prueba de `Range: bytes=0-99` en audio y GLB devolvió 200 completo: FAIL, no evidencia de soporte parcial. No se repitió aquí.

Deriva: `landing/README.md` afirmaba que Pages atendía Range; la observación lo contradice y se corrige. Pendientes: Lighthouse, accesibilidad, Range, guía Search Console y ensayo de recuperación.
