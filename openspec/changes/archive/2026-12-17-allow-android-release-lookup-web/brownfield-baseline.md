# Punto de partida

En 0713615b la política web permite conexiones al origen de la app y al proveedor de identidad. El contrato de #451 requiere consultar la ruta pública de entregas desde Bienvenida y Más. La política bloquea la consulta. No hay otro encargo abierto de connect-src. La [política](../../../../product/app/public/_headers) tiene una única directiva de conexión. [El recorrido de QA](../../../../product/app/scripts/test-qa-e2e.mjs) ya revisa la existencia de CSP. Aplican los límites de D-060 para la publicación.

La rama final parte de a45693a1, integración revisada de 76c04720. Se inspeccionó el nuevo adaptador. La cabecera conservó los mismos bytes desde 0713615b.
