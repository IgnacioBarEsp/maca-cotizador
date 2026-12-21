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


## Validación del candidato integrado

- Dominio y protocolo compartido 1069/1069. Worker con D1 y KV ficticios 781/781 en 56 archivos. Pasaron el tipado de ambos y el contrato p7 con operaciones p6 ya en cola. Los escenarios de época anterior, sesión revocada y autorización denegada revisan que no haya escritura ni recibo inválido.
- Las pruebas del despliegue comprueban API privada y salud pública, preparación, activación, reversión y actualización habitual. Las fases mantienen Pedidos y Presentaciones activos. El cambio de protocolo no incorpora migración de esquema. El ensayo de campo y rollback comprueba la cola y el lector compatible sobre el esquema existente.
- Retrato, teléfono y usuario de Instagram pertenecen a la ficha privada. La vista pública de Mi página solo publica su proyección de catálogo, reseñas y publicaciones autorizadas. La copia diaria y la retención mensual se comprueban con registros ficticios. El libro de canjes y regalos conserva sus recibos. La carrera de Mostrador frente al descarte se resuelve en una sola transacción.
- La autorización de activación conserva los permisos existentes del taller y el código de instalación. La apertura de Pages limita las dos rutas públicas, conserva los límites de los otros endpoints y escribe la credencial de Pages por nombre dentro del mismo despliegue. Las pruebas negativas usan sesión revocada, taller distinto, época obsoleta y falta de permisos. Ninguna prueba escribe datos reales en producción.
- OpenSpec estricto validó 28 cambios y 21 especificaciones. Project OS confirmó paridad de fuentes y espejos. Las pruebas de revisión y archivo dieron 45/45. Las pruebas de diseño y del mapa dieron 20/20 y 12/12. El doctor terminó con los avisos esperados de rama en edición y ausencia de sincronización GitHub desde el doctor de solo lectura.
- Los manifiestos y bloqueos de dependencias de la app, Worker y dominio coinciden con la versión publicada anterior. La auditoría de ejecución devolvió cero señales para Worker y dominio. La app conserva once señales de su árbol previo, incluidas las de Expo CLI y una instalación local de Zod. Este corte no cambia esos paquetes.
- La aprobación de Ignacio cubre la publicación del taller v1.17 y el uso de los servicios existentes. Las nuevas fases no habilitan planes de pago. Los recorridos de navegador se hacen en Edge y WebKit con taller ficticio. El iPhone físico permanece diferido.

[Club y su confirmación](E-566-club-web.md) · [Mi página y los registros legados](E-565-mi-pagina-web.md) · [Retrato y contacto](E-636-retrato-contacto-v117.md) · [Descarte de borrador](E-635-descartar-borrador-v117.md)

El candidato final de app pasó 3351 casos de Vitest y 63 pruebas de herramientas web, además de tipado, lint y exportación. Worker y compartido pasaron sus suites completas sin cambios de código posteriores en esas superficies. El aviso de cancelación de workerd ya aparece en el respaldo y la retención de la versión anterior. La exportación solo avisó de la combinación de variables de color de la terminal.

En `product/server/scripts/produccion-publicacion.test.mjs` (135 pruebas aprobadas):

- La activación exige el lector p7 previo exacto en pausa, revisión 7, UUID y el mismo SHA.
- La primera preparación vuelve al p6 verificado, la primera activación al p7 en pausa y una actualización al p7 activo verificado.
