## 1. Línea base y contrato

- [x] 1.1 Documentar la línea base de `#172` (`3a30373`), aprobar la variante A elegida por Ignacio el 2 de diciembre y validar `openspec` estricto.

## 2. Implementación

- [x] 2.1 Actualizar `QuoteShareScreen.tsx` con encabezado limpio por estado, tarjeta intacta, botón primario en contorno (`>= 48 px`) inmediatamente debajo de la tarjeta con área estable y respaldo «Compartir texto», y lista plana con edición inline y confirmación única protegida frente a cambios concurrentes.

## 3. Evidencia, revisión y cierre

- [x] 3.1 Ampliar pruebas de componente/privacidad y crear recorrido reproducible en Edge (`test-quote-preview.mjs` a `360×800` y `320×560`).
- [x] 3.2 Ejecutar Gemma 4 (`--orden` y descarga inmediata), revisión adversarial de Codex CLI en ambas mitades (código y diseño), corregir hallazgos, redactar `E-030`, completar cierre SDD y hacer commit.
