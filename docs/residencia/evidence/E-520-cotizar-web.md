# Cotizar y retomar en web móvil y de escritorio · #520

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/520) · [Recorrido](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md).

## Elección previa

Se unen las vistas elegidas. Un cambio de etiqueta no conecta la edición con el almacén del taller. Se conservan los contrastes de referencia P-90 a P-98. La comprobación nueva es el recorrido real, con foco en WebKit móvil y Edge de escritorio.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-99. Entrada, inicio, Cotizar, Guardar y Mis cotizaciones del HTML v1.17. Sin variante visual nueva. |
| Huecos | Conservar márgenes, áreas seguras y jerarquía de las vistas elegidas. Verificar teclado, texto grande y desplazamiento. |
| Alcance | Entrar, iniciar receta, cambiar presupuesto y composición, comparar dos opciones, guardar y retomar. Sin cobro ni borrado. Atrás y bloqueo deben respetar la sesión. |
| Símbolo | Conservar iconos con nombre accesible, controles de al menos 48 px donde lo exige el protocolo y estados explicados con texto. |
| Familia | Mantener Caslon y Jakarta, temas y hojas aprobadas. Revisar contraste y foco, catálogo vacío, error y operación sin red. |

## Integración web

Se priorizó la web móvil y de escritorio por decisión de Ignacio. La auditoría de carga queda aplazada hasta nueva indicación. El ensayo usa el paquete de la aplicación con una sesión vinculada sintética en IndexedDB cifrado. Se bloquean destinos externos y se interrumpe la API del taller. No se usaron cuentas reales. El ensayo comienza con una sesión previamente vinculada. La [entrada](E-463-entrada-conectada.md) tiene su propio contraste.

El primer intento con invitada descubrió que el escritor exige autor de cuenta. Se mantuvo esa condición. En PC la columna anterior de 720 px cortaba los controles del editor. Gate deja a la variante elegida todo el ancho incluso durante el bloqueo. El editor toma la composición y el precio del catálogo al comenzar. Mantiene esa referencia durante la edición, también al releer el almacén. Al volver se toma el catálogo vigente. Un aviso permite repetir la lectura si falla.

## Aislamiento y reversión

Reservar un origen nuevo por taller, con EXPO_PUBLIC_STORAGE_WORKSHOP igual a EXPO_PUBLIC_WORKSHOP_ID. La base y la llave de cifrado incluyen la longitud y el identificador del taller para que tampoco se solapen con nombres terminados en -llave. No activar el almacenamiento nuevo en un origen con datos. Sin la marca se conserva la base existente. No hay copia automática, eliminación ni cambio de formato.

EXPO_PUBLIC_ENTRY_WORKSHOP y EXPO_PUBLIC_QUOTE_WORKSHOP deben coincidir con el taller. Se exige sesión vinculada, ámbito, autor válido y credencial disponible. La renovación se mantiene en el acceso previo. Se comprueba el propietario de la sesión al comenzar y dentro de la operación. Una respuesta anterior no autoriza el siguiente guardado. El escritor se ejecuta mediante change y su cola habitual, sin escribir en paralelo. La aplicación conserva su política de retención.

La reversión retira EXPO_PUBLIC_QUOTE_WORKSHOP y conserva el origen y la marca de almacenamiento. Edge abrió así la navegación previa y después recuperó el mismo borrador al reactivar el recorrido. El ejercicio no autoriza migrar bases antiguas ni usar datos del taller.

## Evidencia

WebKit móvil y Edge recuperaron ambas opciones tras cerrar y volver a abrir la página. El bloqueo ocultó la propuesta hasta desbloquear el almacén. Abortar la escritura de la cola conservó la edición para el reintento. El guion [de la aplicación exportada](../../../product/app/scripts/test-workshop-quote-117.mjs) usa el mismo origen antes y después de cambiar de versión. WebKit con interacción táctil a 390 × 844 y Edge a 1366 × 850 verificaron una primera opción con precio fijo y una segunda basada en la receta. Se editó la cantidad de la segunda tras reabrir y se volvió a guardar. El filtro de salida descartó marcas de ensayo. Sin la opción de activación también quedaron fuera las vistas de Cotizar.

El caso corto parte de Inicio y usa un toque para abrir Desde cero. El largo incluye introducir nombre y encargo, añadir una flor, fijar el precio, comparar y elegir un modelo antes de Guardar y salir. Tras recargar se usan dos toques para retomar, en Mis cotizaciones y en la fila. Se revisaron nombre accesible, contraste, teclado y zonas de toque. La pantalla de bloqueo respondió a Intro. La revisión automatizada no sustituye una sesión de VoiceOver en un iPhone físico.

La revisión independiente encontró el rechazo del autor local, la posible mezcla de almacenes, pérdida de edición al refrescar, una espera incorrecta de la fila, el estado de conexión, la renovación de credenciales y el tratamiento de un guardado ya confirmado con lectura pendiente. Las correcciones separan el permiso de iniciar una escritura del permiso para reconocer su resultado. El aviso de relectura permite recuperar la vista. La revisión posterior no dejó hallazgos mayores ni bloqueantes en estos cambios.

La validación de lenguaje detectó un texto de configuración. Se corrigió sin cambiar el control. En WebKit se registró dos veces la advertencia de directiva de teclado no reconocida, al abrir y reabrir. Se clasificó únicamente ese texto del motor. Metro informó sobre la caché de compilación y el color de terminal. Git normaliza finales de línea. Se aplazó Android al cambiar la prioridad. Un intento previo de compilación sin red no encontró fragment-ktx 1.8.9.

Preparación 13/13, tipos, pruebas de aplicación, dominio y constructor, OpenSpec estricto y dos comprobaciones de Project OS. Doctor 14 PASS, 2 WARN por cambios en curso y deuda de GitHub, 13 SKIP. Se conservan las [diferencias](../descartadas.md). Sin activación en producción. No se verificó sincronización remota de las propuestas con datos reales.
