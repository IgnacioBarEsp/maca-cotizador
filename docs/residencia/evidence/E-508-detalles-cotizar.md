# Detalles privados de cotización · #508

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/508) · [Modelo de datos](../10-data-model.md) · [Borrador protegido](E-498-borrador-protegido.md) · [Recorrido de Cotizar](E-506-recorrido-cotizar.md).

## Alcance y titularidad

Ignacio delegó las decisiones técnicas de producto y la entrega con revisión independiente. La prueba se limita a datos sintéticos y a la vía de cotización aislada. El taller conserva su dato y la autoridad sobre el contenido. Este cambio no habilita la ruta de producción ni copia información de clientes. La florista puede nombrar el encargo con hasta 60 unidades UTF-16. El control v1.17 ofrece WhatsApp, Instagram, Mostrador y Teléfono. Un nombre de ramo a medida corresponde al identificador de la opción, no a su posición visual.

## Integridad y privacidad

La amenaza principal es que un dispositivo conserve las dos recetas y descuide los detalles que escribió el otro. Se verifica el valor privado completo y la revisión de base. Una operación antigua no puede retirar en silencio la extensión. Las opciones tienen un orden canónico y el lector rechaza un nombre que no corresponda a la propuesta. El título neutro del registro evita que el encargo aparezca en superficies que leen ese campo. El límite de 16 KiB se aplica al conjunto de la receta y sus detalles. El límite total del registro sigue vigente.

La cuenta activa de un taller puede cotizar según la [matriz de permisos](../../../product/shared/src/domain/accounts.ts). El anfitrión debe vincular el almacén y la sesión antes de escribir. La [entrada del servicio](../../../product/server/src/index.ts) y el [receptor](../../../product/server/src/sync.ts) mantienen los controles de aislamiento, autorización, revisión y anonimización. Se conserva el mismo campo privado y la misma política de retención. Sin nueva tabla, privilegio o dependencia. La prueba de restablecimiento se limita a D1 simulado.

## Resultados

- Al reabrir con otra sesión del mismo taller se recuperaron encargo, canal, nombres por identidad, opción activa y precio. El título permaneció neutro.
- Se rechazaron el encargo demasiado largo, un canal ajeno, opciones de catálogo, identidades repetidas o fuera de orden y un nombre que superaba el límite en bytes.
- La propuesta sin detalles conservó los bytes del escritor anterior. Los escritores local y remoto rechazaron la degradación de una propuesta con detalles.
- La operación repetida no creó otra versión, el dispositivo con base anterior recibió conflicto y quedó la revisión 2 con el encargo actualizado.
- La restauración privada recuperó los detalles. La copia mensual no los contenía y el servicio rechazó reinsertarlos tras anonimizar la cotización.

[Dominio](../../../product/shared/test/paired-quote117.test.ts), [dispositivo](../../../product/app/src/quote/saveEditor117.test.ts), [receptor](../../../product/server/test/paired-quote117.test.ts) y [restauración](../../../product/server/test/backup.test.ts).

## Hallazgos y compatibilidad

El primer ensayo de guardado y respaldo rechazó la extensión al reconstruir la receta. El lector anterior admitía solo los campos de la receta. Ahora el [adaptador](../../../product/shared/src/domain/quote-details117.ts) separa los detalles antes de aplicar el formato existente y comprueba después los bytes del conjunto. Se corrigieron el uso de la revisión temporal en las pruebas y la lectura de los detalles desde el valor privado en vez de buscarlos en el registro exterior.

La revisión independiente identificó una segunda copia del encargo en memoria, el descarte silencioso de una propiedad adicional en la lista de nombres y una carencia de cobertura de bytes. Se reprodujeron los dos primeros fallos antes de corregirlos. Al reabrir, la receta ya no contiene una copia antigua del encargo. La actualización posterior recupera el valor nuevo. Se comprueban de forma independiente los bytes previos, 4096 caracteres de cuatro bytes, UTF-16 incompleto y listas con propiedades ajenas.

## Reversión

Detener el escritor nuevo antes de retirar la integración. Mantener el lector compatible y la validación de la revisión, sin reescribir los registros. La versión anterior puede abrir los datos de formato original. Para borradores ampliados, recuperar la copia privada en un almacén vacío y usar el lector compatible. Se ensayó el rechazo de restauración sobre datos existentes, seguido de restauración sobre un almacén sintético vacío. No se migra la base ni se activa el guardado desde la interfaz.

## Controles

DoR 13/13 y tipos de los tres paquetes correctos. Pasaron las 58 pruebas dirigidas, 539 de dominio, 2121 de aplicación, 63 scripts de aplicación, 338 de servidor y 62 del constructor. OpenSpec estricto 43/43 antes del archivo y Project OS estable en dos ejecuciones. Doctor 14 PASS, 2 WARN por árbol de trabajo y deuda de GitHub, 13 SKIP. Git normaliza finales de línea.

El aviso de cancelación de workerd en la suite de respaldo se había registrado [antes del cambio](E-498-borrador-protegido.md) y no apareció al ejecutar por separado las cinco pruebas de cotización emparejada ni al aislar el caso de restauración. Los scripts de servidor en Windows con Git Bash dieron 127 PASS, 4 FAIL y 1 SKIP por ausencia de keytool. Se requiere que la [CI de producto en Linux](../../../.github/workflows/product.yml) ejecute los cinco casos de APK antes de integrar.
