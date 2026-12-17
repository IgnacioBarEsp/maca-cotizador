# Actualización de la política web sin conexión · #455

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/455) · base a0528dae. Alcance del equipo de aplicación web. Implementación y pruebas de DeepSeek V4.1 Flash 1214 vía OpenCode Go. Dirección, ejecución y comprobación independientes.

## Riesgo y reproducción

La [política de red](E-452-consulta-web.md) acompaña al documento. Si solo cambiaban las cabeceras, Workbox podía conservar la respuesta anterior, impidiendo tanto conceder como retirar el permiso. FAIL previo reproducido con HTML idéntico, misma revisión y espera de actualización agotada en Edge. Se corrigió antes el lector de revisiones de la prueba para reconocer los objetos del manifiesto minificado.

El [generador](../../../product/app/scripts/build-service-worker.mjs) calcula SHA-256 sobre la revisión original del documento y los bytes de las cabeceras. Esto puede refrescar el documento por un cambio de cabeceras ajeno a la consulta. No añade destinos, no almacena las peticiones a la API y no toca credenciales, sesiones, bases del taller ni procesos de sincronización.

## Evidencia local

Desde la raíz, con Edge instalado y `MACA_PLAYWRIGHT_MODULE` apuntando al módulo de Playwright, ejecutar `node --test product/app/scripts/offline-policy.test.mjs product/app/scripts/test-offline-release-policy.mjs`.

- PASS 2/2. Cambiar solo las cabeceras cambia la revisión del documento y mantiene la del script. Compilar dos veces produce las mismas revisiones. El manifiesto excluye `_headers`. Cambiar HTML actualiza el documento. La falta del documento o de las cabeceras detiene la compilación.
- Edge aplica la política anterior, la nueva y la anterior de nuevo sin perder la operación pendiente. Una sola sesión. La instalación de cada actualización usa la red local. Las tres recargas sin red reciben la respuesta del service worker, ejecutan el script y conservan la preferencia de localStorage y el registro sintético de IndexedDB. El navegador señala una infracción de conexión en la primera y última fase. Durante la segunda se espera hasta dos segundos para detectar infracciones tardías. La consulta falla sin red en las tres. Se intercepta la ruta externa.
- PASS de tipos, 1902 pruebas de aplicación, 43 de scripts, incluidos los controles de configuración y los negativos de acceso de la aplicación. Exportación web de Expo aislada y generación de 13 recursos, 5610 KB. Sin dependencias nuevas. Aviso Git de normalización CRLF a LF sin cambio funcional.
- Constructor 62/62, controles de adopción y capacidades, recuperación de transacción y dos ejecuciones estables de Project OS. Doctor de solo lectura con 14 PASS, 0 FAIL, 2 WARN por trabajo local y deuda remota fuera del diagnóstico, 13 SKIP. Las omisiones se mantienen separadas de los resultados aprobados.

## Revisión y recuperación

Revisión independiente de código y alcance. Se resolvió el Major de cobertura de IndexedDB y se comprobaron la ejecución del recurso y el efecto de la política, incluida la demora del evento. Sin cambios de interfaz. Se conservan tarea, ubicación, acción y resultado de los recorridos existentes. Medición visual SKIP. Sin decisiones pendientes de diseño para este generador.

Para retirar el permiso, restaurar las cabeceras anteriores y reconstruir con el generador corregido. Verificar la actualización en línea y recargar. Esta reversión de política se ensayó en Edge. Una pestaña ya abierta conserva la política hasta navegar de nuevo. Si falla el propio generador, revertir el cambio y publicar juntos documento revisado y cabeceras, verificando antes en QA que se sustituye la copia anterior. Conservar los datos locales. Quedan fuera del ensayo las instalaciones físicas, la migración de una cola real y cualquier publicación de producción.
