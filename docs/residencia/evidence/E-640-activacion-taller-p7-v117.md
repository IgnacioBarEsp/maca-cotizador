# E-640 · Preparación del despliegue p7

[Encargo #640](https://github.com/IgnacioBarEsp/maca-cotizador/issues/640) · 2026-12-20

Producción comprobada en `b5a7460759dd9ca52c04fe32362dcf2ee9d9a49c` antes del cambio. La sonda privada devolvió 401 y marcó Pedidos y Presentaciones activos.

| Evidencia | Resultado local |
|---|---|
| Compatibilidad del transporte y las operaciones p6 pendientes, `0ce28954` | PASS · 31 pruebas del Worker |
| Fases y reversión del despliegue, `13d550fc` | PASS · 127 pruebas de los scripts |
| Estados y señales del Worker aislado, `13d550fc` | PASS · 17 pruebas |
| Revisión independiente del despliegue de esos dos commits | 0 Blockers y 0 Majors. Se aclaró cuándo se fija el corte histórico. |

Quedan pendientes los recorridos del candidato combinado y las sondas de preparación y activación en producción.
