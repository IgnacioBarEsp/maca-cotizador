# Brownfield baseline — Experiencia MACA

## 1. Estado actual

- **App** (`product/app`):
  - la lógica del catálogo está validada (E-012, E-013);
  - las pantallas son formularios genéricos con palabras de sistema;
  - no tiene la marca de MACA ni fotos, y abre en «Materiales».
- **Servidor:** no guarda imágenes. El diccionario ya tiene el campo `photoKey` del ramo (D-044).
- **Plan de experiencia:** aprobado el 14 de noviembre, sin versionar. La dirección B se eligió el 26 de noviembre.

## 2. Superficie tocada

- **App:**
  - interfaz completa en `src/ui/` y `src/shell/`;
  - fotos en `src/catalog/images.ts` y `src/platform/photo.ts`;
  - transporte y sesión;
  - mensajes;
  - recursos de marca;
  - `app.json` y dependencias.
- **Servidor:** `src/images.ts`, rutas y códigos de error.
- **Shared:** dos códigos de error.
- **Documentación:** el plan de experiencia, D-045 y D-046, E-014, la historia, el backlog, los índices y las guías.
- **Externo:** #110 y #42, y sus items del Project.

## 3. Comportamiento objetivo

- La app se ve como la dirección B y habla como florista; una prueba lo protege.
- Los ramos tienen foto, sincronizada entre los dos dispositivos.

## 4. Fuera de alcance

- El cotizador, las cotizaciones y los pedidos.
- Migraciones, cambios al protocolo o al motor de precios, y carga del catálogo real.
