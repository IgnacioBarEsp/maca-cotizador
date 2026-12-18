# Guardado protegido de opciones · #498

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/498) · [Modelo de datos](../10-data-model.md) · [Formato privado](E-492-guardar-opciones.md) · [Límites](../descartadas.md).

## Contrato y titularidad

Por delegación de Ignacio se autoriza el ensayo con datos sintéticos. Sin importación, medios privados, credenciales reales, activación pública ni cambios de interfaz. Un solo registro de cotización protege la propuesta. La extensión opcional admite hasta 16 KiB, con el límite conjunto de 32 KiB y sin migración masiva. La parte visible del registro representa la opción activa sin duplicar notas, motivos ni adjuntos. Guardar localmente no confirma la sincronización.

La cuenta activa del taller puede cotizar según [la matriz de permisos](../../../product/shared/src/domain/accounts.ts). El anfitrión debe proporcionar el almacén de esa sesión y comprobar con cada acción que conserva el acceso. La aplicación comprueba vigencia y autor. El [servicio](../../../product/server/src/index.ts) comprueba que coinciden taller, D1, KV y proyecto de identidad antes de despachar una solicitud aislada. El [receptor](../../../product/server/src/sync.ts) valida autor inicial, identidad de propuesta, estado, versión y contenido de ambas opciones. El simulador fuerza también el caso de un marcador de otro taller sobre la misma base. El receptor rechaza la escritura pero puede devolver el registro actual al informar el error. No se admite compartir la base ni saltar la comprobación previa del servicio.

## Resultados observados

- En la nueva sesión se recuperaron las dos opciones, la selección, la receta, el precio y el motivo privado sin reutilizar la sesión anterior.
- El precio parcial de la opción inactiva, una foto pendiente, la sesión vencida y una edición con base obsoleta impidieron confirmar el guardado.
- La lectura anterior conservó las cotizaciones clásicas y no pudo abrir ni enviar la pareja como receta única.
- Taller, autor o propuesta incorrectos, una proyección alterada, un adjunto, la opción inactiva dañada y el exceso de tamaño fueron rechazados.
- Repetir la operación no duplicó la cotización y la versión atrasada de otro dispositivo no sustituyó las dos opciones actualizadas.
- La restauración privada recuperó las dos opciones, la mensual excluyó el contenido privado y el servidor rechazó reintroducirlo tras la anonimización.

[Aplicación](../../../product/app/src/quote/saveEditor117.test.ts), [dominio](../../../product/shared/test/paired-quote117.test.ts), [sincronización](../../../product/server/test/paired-quote117.test.ts) y [restauración](../../../product/server/test/backup.test.ts). El ensayo de reinserción coloca en D1 local la salida real del anonimizador y comprueba la respuesta del receptor. La copia diaria se restaura en almacén sintético vacío tras comprobar que se rechaza restaurarla sobre el almacén ocupado. La mensual conserva el identificador sin la extensión privada.

## Revisión independiente

Se detectaron y cerraron cuatro riesgos. Se bloqueó el borrado genérico, la reducción silenciosa o sustitución de opciones y la reapertura sin autor autorizado. Se confirmó que también se valida la opción inactiva. La lectura anterior queda separada. El modelo no admite la pérdida de opciones al guardar, incluso si se operó sobre la revisión actual. Una futura eliminación explícita necesita su propio recorrido con Deshacer.

Los primeros ensayos fallaron por la revisión transitoria que se reinicia al reabrir, expectativas de sesión y costo incorrectas, un identificador de prueba que apuntaba al material y la reutilización de una época de restauración. Se corrigieron las causas y se repitieron las pruebas. El identificador de sesión nunca se persiste.

## Controles y reversión

PASS en tipos de los tres paquetes, 26 pruebas dirigidas incluidas las de respaldo, 537 de dominio, 2076 de aplicación, 63 scripts de aplicación, 337 de servidor y 62 de constructor. Preparación 13/13, OpenSpec estricto 44/44, Project OS conforme dos veces. Doctor 14 PASS, 2 WARN por deuda de GitHub y árbol de trabajo, 13 SKIP. Git normaliza finales de línea. El aviso de cancelación de workerd también se reproduce en la prueba de respaldo anterior sin los cambios. No apareció al ejecutar por separado el nuevo respaldo o el archivo de opciones.

El conjunto de scripts de servidor en Windows dio 124 PASS, 7 FAIL y 1 SKIP. Git Bash corrigió los tres fallos de intérprete. Quedaron 127 PASS, 4 FAIL y 1 SKIP por falta de keytool. Se exige la [ejecución completa de Linux](../../../.github/workflows/product.yml) para integrar.

La ruta sigue desactivada. Para revertir, suspender las escrituras nuevas, conservar lector y copia privada, comprobar las cotizaciones anteriores y ambas opciones en un almacén vacío y retirar por PR la conexión de guardado. No reducir una propuesta a su primera opción.
