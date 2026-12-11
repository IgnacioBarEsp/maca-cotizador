# Tareas de guard-tab-change-in-catalog (#264)

## 1. Implementación

- [x] 1.1 Registrar la línea base y el delta de `product-experience`.
- [x] 1.2 Escribir las pruebas que fallan antes: pestaña en el insumo y en la carga, y «‹ Catálogo» en la carga.
- [x] 1.3 Pasar la guarda de Catálogo al insumo y a la carga, con `tabLeave.ts`, sin tocar `Root.tsx`.
- [x] 1.4 Abrir la ventana de la casa en la carga y declarar «Descartar la carga» en `flows/registry.ts`.
- [x] 1.5 Corregir lo que halló la revisión adversarial ([diseño](design.md#revisión-adversarial)).

## 2. Evidencia

- [x] 2.1 Correr Vitest, TypeScript y `npm test` ([diseño](design.md#evidencia-local)).
- [x] 2.2 Recorrido jsdom a 360 × 800 en `main` y en la rama.
- [x] 2.3 Revisión adversarial desde un contexto limpio.
- [x] 2.4 Nota [Local] en P-04, ensayar el rollback, completar [E-066](../../../../docs/residencia/evidence/E-066-tab-change-guard-archive.md) y revisar las guías de residencia.
