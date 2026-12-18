# Foto de referencia en la web · #522

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/522) · [Recorrido](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md) · [Conservación](E-518-fotos-por-opcion.md).

## Elección previa

Se conserva el panel Foto del ramo que Ignacio eligió en el HTML v1.17. Su forma y el botón ya existen en el editor web. Se conecta la acción sin añadir navegación. La referencia de trabajo es privada. Seleccionar una imagen para un mensaje será una decisión aparte.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-100. Foto del ramo dentro de la opción activa en Cotizar. |
| Huecos | Mantener título, explicación y botón en bloque. La miniatura se coloca antes de Quitar foto y Cambiar foto. |
| Alcance | Adjuntar foto abre el selector del sistema. Cancelar mantiene el estado. Quitar foto ofrece Deshacer. |
| Símbolo | Icono de cámara con texto, nombre de miniatura y controles accesibles de al menos 48 px. |
| Familia | Conservar Caslon y Jakarta, el color de tinta y el tratamiento de los paneles. Probar en WebKit móvil y Edge. |

## Comprobación en la aplicación

PASS con la exportación web del taller aislado, cuenta sintética vinculada y API sin conexión. [Recorrido reproducible](../../../product/app/scripts/test-workshop-quote-117.mjs) en WebKit móvil 390 × 844 y Edge PC 1366 × 850. Evidencia local en `522-shots-five` y `522-e2e-five.log`. El selector admite JPEG, PNG y WebP. El aviso informa del uso privado. Los controles tienen nombre y foco de teclado, 56 px de alto y texto junto al símbolo. La vista móvil conserva márgenes de 20 px. El escritorio usa dos columnas. Se comprobó que no hubiera desplazamiento horizontal.

- Tras reabrir, cada opción recuperó su foto y su precio. En el primer ensayo, abrir Comparar soltaba una imagen pendiente. La conservación ahora abarca los diálogos.
- Cancelar mantuvo la foto anterior y Deshacer recuperó la retirada. Se sustituyó la segunda, se quitó y se recuperó antes de guardar.
- La selección tardía no cambió ninguna de las dos opciones. El selector terminó después de cambiar de opción. El editor comprueba la identidad de sesión, revisión, bloqueo y estado visible antes de aceptar la lectura. Una vista bloqueada oculta la imagen. La pantalla de acceso de Edge ocultó el encargo.
- En WebKit se apartaron las dos imágenes locales de ensayo conservando sus referencias. Reintentar recuperó la miniatura después de restaurar los datos. En Edge se interrumpió la transacción de escritura y se volvió a guardar sin perder la edición. Se desactivó el recorrido en el mismo origen, se comprobó la navegación anterior y se volvió a abrir la cotización con ambas imágenes.

## Privacidad y revisión

El almacén cifrado del taller recibe la operación, los bytes privados y su cola en una sola escritura. La operación contiene referencias. Solo se preparan las claves activas para el permiso de escritura de la sesión. La foto se comprime y pierde metadatos antes de quedar en memoria de trabajo. No hay mensaje automático ni exportación pública. El usuario conserva la titularidad de sus imágenes. No se usaron fotos reales.

La revisión independiente de código y diseño detectó tres problemas mayores. Una foto retirada sin conexión seguía en cola después del acuse. El navegador conservaba direcciones temporales de archivos. Una referencia sin copia local quedaba sin explicación. Se corrigieron la limpieza al confirmar operaciones, la liberación del archivo temporal y la recuperación de vistas previas. Se conserva la razón del error y se explica la espera durante Deshacer. La segunda lectura no dejó problemas mayores. Se corrigió además la llamada por defecto de la cola que señaló TypeScript. La red queda fuera del turno de escritura y la actualización final se coordina con el motor. [Caso de sustitución antes de sincronizar](../../../product/shared/test/retention-device.test.ts) y [pruebas del guardado](../../../product/app/src/quote/saveEditor117.test.ts).

## Resultado y límites

PASS en tipos de aplicación y dominio. 2 203 pruebas de aplicación, 63 de scripts y 544 de dominio. Constructor 62, OpenSpec estricto y doble verificación de Project OS conformes. Doctor 14 PASS, 2 WARN por árbol en curso y consulta de deuda de GitHub, 13 SKIP. WebKit avisó dos veces de que ignora la directiva de teclado `interactive-widget`. No se afirma ejecución en un iPhone físico, lector de pantalla, escala al 200 % ni medición nueva de contraste. Sin cambio de paleta. Sin ensayo masivo adicional ni despliegue de producción. [Diferencias](../descartadas.md).

Si aparecen imágenes cruzadas o perdidas, desactivar Cotizar v1.17 y preservar el origen y la cola. Recuperar el acceso con el lector compatible. La reversión no borra ni migra el almacén. La transferencia a un servidor real y el tratamiento público de la foto están fuera de este ensayo.
