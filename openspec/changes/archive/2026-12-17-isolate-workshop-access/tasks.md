# Evidencia de #443

## 1. Contrato

- [x] 1.1 Verificar [#443](https://github.com/IgnacioBarEsp/maca-cotizador/issues/443) y su Project. DoR de propuesta sin fallos. Revisar la [base](brownfield-baseline.md) y el [diseño](design.md).

## 2. Ejecución

- [x] 2.1 Conservar validación de identidad en servidor. Rechazar invitada sin credencial, pendiente, persona ajena y cuenta permitida sin rol activo en modo aislado. Conservar acceso histórico en el punto de entrada actual.
- [x] 2.2 Exigir coincidencia del taller configurado por el servidor con las marcas de D1 y KV. Una configuración incompleta o cruzada se detiene sin leer datos de negocio ni emitir credenciales. El cliente no elige recursos.
- [x] 2.3 Verificar aislamiento entre dos talleres con claves de negocio repetidas. No reutilizar credenciales, permisos ni medios del otro taller. Aplicar revocación al reintentar y proteger la última administradora explícita.

## 3. Cierre

- [x] 3.1 Validar perfiles, enlaces, guías, secretos, compatibilidad y reversión.
- [x] 3.2 Revisión adversarial por otro revisor y resolución de bloqueos. Preparar controles de archivo.

## Verificación local del 17 de diciembre de 2026

DeepSeek V4.1 Flash 1214 por OpenCode Go fue el único implementador de código y pruebas. Validación independiente con Node 24.18.0. Las pruebas usan firmas efímeras y dos pares de recursos Miniflare locales. No se enviaron datos del taller al implementador ni se configuraron accesos reales.

- Antes de los cambios pasaron 48 pruebas de cuenta, vínculo y sesión. La política histórica de lista permitida sin fila queda caracterizada. Se conserva para su propia entrada.
- Fallos corregidos. La firma inferida del Worker rechazaba Request en TypeScript. El primer ensayo omitió la marca de identidad y D1 rechazó la introspección de tablas. Se sustituyó por conteos explícitos. La prueba de compatibilidad esperaba la palabra inglesa para una solicitud pendiente y falló ante el literal real en español. Cada corrección volvió al mismo modelo.
- En product/server pasaron npm run typecheck y los seis archivos de acceso, roles, sesión, vínculo y presupuesto D1, 58/58. Las seis pruebas nuevas de la entrada aislada incluyen el rechazo de datos, permisos o credenciales de otro ámbito, dos imágenes distintas bajo la misma clave, lecturas separadas, el límite de cinco segundos ante KV detenido y recuperación.
- En product/app pasaron 80 pruebas de entrada, uso local, sesión, cambio de cuenta e identidad, y cinco de variantes de instalación. Un aviso de React sobre act en la prueba de seguridad máxima se clasificó como anterior al cambio de servidor. La repetición enfocada pasó sin ese aviso. Las otras 30 pruebas omitidas por el filtro no cuentan en esa repetición.
- WARN reproducidos en ejecuciones completas tanto en la base como con el cambio. workerd informa de una petición cancelada por falta de respuesta, de causa no determinada. Los mensajes de los casos de retención corresponden a la ausencia deliberada de la marca de 0004 y a una muestra sintética. Los seis casos aislados pasan sin esos mensajes. No se oculta ni se reclasifica el aviso como prueba satisfactoria.
- Corte aprobado de servidor, 298/298 en 29 archivos. Se cotejaron diez archivos con las respuestas y correcciones del implementador. Se conservaron las huellas de los 17 encargos.

Revisión adversarial independiente de código y diseño en contexto limpio. Se corrigieron tres Major. El límite de IP se aplica antes de preparar D1 y un binding ausente ya devuelve un error acotado. El proyecto Firebase se compara con la marca de D1. Repetir una baja no elimina una solicitud posterior. Se corrigieron también los Minor de correo pendiente y compatibilidad de bajas históricas. La reautorización rota las credenciales previas de la cuenta sin señalar robo de dispositivo ni eliminar el trabajo guardado de otras personas. El revisor verificó las correcciones de forma estática. La ejecución correspondió al orquestador. Revisión final sin Blocker, Major ni Minor abiertos.

Reversión ensayada con git archive de 0ba430f9 en un directorio separado, npm ci offline y TypeScript correcto. Pasaron 51/51 casos de acceso y presupuesto y 291/291 de servidor en la base anterior. No se aplicaron migraciones. No conectar la entrada anterior a una base aislada. Recuperación del laboratorio con los enlaces D1 y KV originales y una administradora explícita.

El modo histórico conserva el contrato de fundadoras en su entorno. El modo nuevo es una entrada HTTP independiente y no se conectó a ninguna ruta del sitio. Sin activación implícita.

Se acotó la cláusula histórica de administración implícita en product-foundation. El permiso de la cuenta se comprueba con fuentes del taller. Dos entornos no deben compartir base, KV, claves de respaldo, origen, instalación ni proyecto de identidad durante la activación.

Sin cambios de versión, lockfiles o dependencias. WARN de instalación por glob 11.1.0 y 13.0.7 transitivos preexistentes en la app. Se usaron las versiones fijadas.

OpenSpec 1.6.0 validó 44/44. Los siete enlaces relativos del expediente resolvieron.

DoR 13/13. Seis guías revisadas y 16 carpetas privadas bajo control. Sin valores privados. Constructor 1.0.0 de 71b86233, 62/62 pruebas de capacidades, adopción y preparación, incluida recuperación tras interrupción. Dos ejecuciones de project-os:check sin deriva, OPSX y deuda correctos. Doctor 14 PASS, 0 FAIL, 2 WARN por cambios locales y sincronización GitHub fuera del doctor. Los 13 SKIP corresponden a perfiles inactivos, MCP e índices.

El comando conjunto de archivo con selector explícito y --run-local pasó 20/20, sin excepciones. OpenSpec local sincronizó el delta y archivó el expediente. La evidencia remota corresponde a la PR enlazada desde la incidencia.
