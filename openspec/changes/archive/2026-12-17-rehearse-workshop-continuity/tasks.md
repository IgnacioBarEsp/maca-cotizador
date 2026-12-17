# Evidencia de #445

## 1. Contrato

- [x] 1.1 Verificar [#445](https://github.com/IgnacioBarEsp/maca-cotizador/issues/445) y su Project. DoR de propuesta sin fallos. Revisar la [base](brownfield-baseline.md) y el [diseño](design.md).

## 2. Ejecución

- [x] 2.1 Separar aplicaciones por taller y origen con identidad estable, sin respaldo automático de Android. Rechazar configuración incompleta o cruzada y conservar variantes anteriores. Verificar cola, sesión, fotos y conmutación de cuenta en laboratorio.
- [x] 2.2 Verificar taller, proyecto, almacén y huella de llave antes de copiar. Ensayar restauración cifrada en base marcada vacía del mismo taller. Rechazar destino cruzado, copia incompleta y repetición destructiva. Conservar borrados y rotar época.
- [x] 2.3 Preparar sin escribir un lote por taller y versión con referencias estables, dependencias, huellas de contenido y permisos de foto. Bloquear referencias faltantes, cambios posteriores, duplicados o cruce de talleres. Ensayar reanudación, confirmación perdida y recuperación.

## 3. Cierre

- [x] 3.1 Validar perfiles, enlaces, guías, secretos, compatibilidad y reversión.
- [x] 3.2 Revisión adversarial por otro revisor y resolución de bloqueos. Preparar controles de archivo.

## Verificación local del 17 de diciembre de 2026

Solo DeepSeek V4.1 Flash 1214 mediante OpenCode Go implementó código, pruebas y correcciones. Validación independiente con Node 24.18.0. Material sintético. Sin acceso a datos privados o a la carga real.

- Línea base de 110c1339. Cinco casos de variantes, 209 de almacenamiento, imágenes, sesión y cambio de cuenta, 13 de respaldo y taller y 12 de paquete de catálogo. El cambio de cuenta cubre interrupciones de escritura y recuperación de cola, fotos y conflictos. La prueba de SQLite usa un adaptador local. No demuestra el cifrado en un dispositivo físico.
- App. TypeScript y exportación web sin vitrina correctos. Pasaron 1850/1850 casos Vitest en 153 archivos y 42/42 de scripts. Incluyen 22 de configuración y nueve de identidad nativa. Expo resolvió dos paquetes distintos en A → B → A y rechazó cambiar de origen con el paquete fijado. Se exportó localmente el paquete JavaScript de Android para el taller sintético y se comprobaron las referencias de identidad en el archivo Hermes. Los avisos de NO_COLOR y FORCE_COLOR de Metro afectan al formato de consola. El archivo no es un APK firmado. Se corrigieron los datos sintéticos del primer ensayo y la incompatibilidad de tipos de la prueba con node:crypto.
- Edge. Pasó el ensayo con dos orígenes en el mismo contexto, cifrado IndexedDB, registro, cola, foto y marcador sintético de sesión. FAIL en dos recorridos auxiliares previos. El ejecutor informó 36 fallos y dos cancelaciones. Los guiones de cuenta y retención esperan una pestaña Ajustes que ya no existe en 110c1339. No se tocaron esos archivos ni las rutas. SKIP de dispositivo físico y de instalación de APK. Estos resultados no certifican una sesión autenticada entre dos teléfonos.
- Dominio compartido. TypeScript correcto y 399/399 pruebas. Las 49 de preparación incluyen permisos de foto, referencias ausentes, ediciones, tipos y ámbito de inventario y recibos. Se reprodujeron los fallos de recibo e inventario ajenos al lote y se verificaron los negativos tras la corrección.
- Servidor. TypeScript correcto. En el primer intento el decodificador no coincidió con los tipos del Worker. Las pruebas iniciales borraban marcas de migración y reutilizaban KV entre casos. Se restauraron las condiciones originales de cada ensayo, se conservaron los bytes de los trozos y se exigió la baja de clienta. El conjunto completo pasó 303/303 antes de añadir un negativo más. En el corte final pasaron 6/6 casos de copia y restauración. WARN de workerd durante la suite completa, reproducido antes en la prueba de cron histórica. No aparece en las pruebas aisladas de recuperación.
- Se cotejaron los once archivos de código y pruebas con 23 respuestas aceptadas de 26 sesiones verificadas. Se excluyeron una salida vacía y dos propuestas de prueba. El caso final verifica que cambiar el registro de configuración bloquea la restauración aun con el permiso de destino vigente.

Revisión adversarial independiente de código y diseño en contexto separado. Se corrigieron tres Major. La instalación exige una combinación aprobada, la app contrasta el paquete nativo con el JavaScript antes de montar la sesión, y el inventario huérfano bloquea la preparación tras pérdida del recibo. El revisor confirmó las correcciones. Sin Blocker o Major abiertos. Los Minor de ausencia simultánea de módulo y marcador, identificación visual de paquetes y pérdida del recibo se acotan en E-445. Se corrigieron espacios en la clave, aislamiento de variables del ensayo y cobertura de destino marcado con contenido. No se modificaron pantallas. No distribuir una variante que se quede sin montar ante una identidad incorrecta sin diseñar antes su recuperación.

Reversión verificada en laboratorio. Los destinos antiguos de QA y producción conservaron sus identificadores. El ciclo A → B → A volvió al paquete de origen. Los rechazos no cambiaron la base de destino, el reintento con el trozo completo funcionó y la fuente permaneció intacta durante la restauración. Mantener detenida la activación y volver al binario original sin desinstalarlo. El plan no escribe. No revertir esquemas ni reinstalar datos de otro taller.

Cambios limitados a la variante optativa, validación de arranque, módulos de laboratorio y pruebas. Los recorridos de Edge previos a la navegación vigente permanecen fuera de las pruebas satisfactorias.

Se documentó en E-445 el desfase de Ajustes. Los guiones antiguos buscan una pestaña, mientras que Hoy tiene un botón. No se alteraron los guiones ni se contaron como aprobados. El operador debe reconciliar también cuentas y dispositivos después de una recuperación.

Sin paquetes, cambios de versión ni lockfiles nuevos. ExpoApplication es transitivo en el entorno de ensayo. Exigir binario limpio y presencia del módulo antes de cualquier instalación. El ensayo independiente de Edge usó las herramientas locales con página y respuestas en memoria.

OpenSpec local 1.6.0 validó 44/44 antes del archivo. Siete enlaces relativos del expediente resueltos antes del archivo.

DoR 13/13. Seis guías revisadas y 16 carpetas privadas bajo control. Sin valores privados. Constructor 1.0.0 de 71b86233, 62/62 pruebas de capacidades, adopción y preparación, incluida recuperación tras interrupción. Dos ejecuciones de project-os:check sin deriva, OPSX y deuda correctos. Doctor 14 PASS, 0 FAIL, 2 WARN por cambios locales y sincronización GitHub fuera del doctor. Los 13 SKIP corresponden a perfiles inactivos, MCP e índices.

El comando conjunto de archivo con selector explícito y --run-local pasó 20/20, sin excepciones. OpenSpec local sincronizó el delta y archivó el expediente. La evidencia remota corresponde a la PR enlazada desde la incidencia.
