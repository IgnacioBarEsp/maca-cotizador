# Brownfield baseline — spike Expo universal MACA

## 1. Estado actual

El repositorio tiene documentación, Project Engineering OS y specs de residencia/discovery, pero no contiene código de producto ni dependencias Expo.

## 2. Superficie tocada

- `spikes/expo-universal-sync/` como subproyecto aislado.
- Documentación/evidencia de Residencia y el change OpenSpec de #33.

## 3. Comportamiento actual

No existe persistencia, cola, gateway, cuenta ni UI de producto que modificar.

## 4. Comportamiento objetivo

El spike prueba con datos ficticios SQLite local, outbox, reconexión y concurrencia en web; Android/iPhone tendrán protocolo Expo Go y evidencia independiente.

## 5. Compatibilidad y legado

No hay código legado ni datos a migrar. Los documentos de discovery siguen siendo la política vigente; el spike no los reemplaza.

## 6. Owner y fuentes

Owner: Ignacio Barboza Espinoza. Fuentes: issue #33, `docs/residencia/07-technical-discovery.md`, `docs/residencia/03-decisions.md` y `openspec/specs/technical-discovery-architecture/spec.md`.

## 7. Evidencia prevista

Pruebas unitarias de dominio, smoke SQLite web, revisión de dependencias/licencias, protocolo Expo Go, revisión adversarial y ADR recomendado.

## 8. Exclusiones

No proveedor, backend, autenticación, datos de MACA, catálogo, cotizador, pagos reales, publicación, perfil técnico de producción ni cambio de las 500 horas oficiales.
