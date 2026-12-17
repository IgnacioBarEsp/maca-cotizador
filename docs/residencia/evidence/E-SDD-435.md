# Archivo explícito de un cambio entre varios

Verificación del 17 de diciembre de 2026 en Windows. [Expediente de #435](../../../openspec/changes/archive/2026-12-17-pass-archive-change-selector/tasks.md) y [suite](../../../scripts/ready-archive.test.mjs).

- Selección única entre 23 cambios. La ejecución real de `npm run sdd:ready:archive -- --change pass-archive-change-selector --run-local` comprobó las guías y las fuentes privadas antes de aprobar 20 controles. Los 22 árboles anteriores conservaron sus identificadores.
- Selector inválido, ausente o duplicado. Se verificó el rechazo antes de invocar el constructor en las pruebas con procesos simulados. También se comprobó el rechazo del duplicado en la entrada real de npm.
- Propagación de fallos. Un nombre inexistente sin revisión devolvió 1 sin iniciar el constructor. Con revisión válida y expediente pendiente el constructor devolvió 1 con seis fallos y JSON legible con npm en modo silencioso. Las 12 pruebas de coordinación pasaron, incluidas la interrupción tras el primer fallo y la propagación del código de salida del segundo proceso.
