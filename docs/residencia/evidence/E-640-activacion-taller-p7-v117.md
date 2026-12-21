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


## Vista previa de Pages · 20 de diciembre

El paquete previo mantuvo 22 ramos, los 17 textos sin JavaScript y la política de contenido sin nuevos orígenes. Verificadas portada, JSON de ruta, un modelo 3D móvil y una foto adaptable. El audio de escritorio y el móvil devolvieron HTTP 206 con `Range`. En Pages quedaron preparadas la dirección del Worker y la credencial compartida, registradas solo por nombre. La página de producción conservó su despliegue anterior. El JSON conectado queda por validar al activar p7.

[Vista previa verificada en Pages](https://837ffaa7.maca-floreria.pages.dev/)

La revisión del despliegue incluyó los límites separados para JSON y fotos y la credencial de Pages. La suite de configuración, fases y reversión pasó 135/135 con Wrangler fijado por el repositorio. El archivo privado del despliegue conserva las otras credenciales del Worker. [Comandos de Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/workers/)
