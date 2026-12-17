# Caché de compilación de cada taller · #465

17 de diciembre de 2026 · [#465](https://github.com/IgnacioBarEsp/maca-cotizador/issues/465) · base 0f9b31b9. [Configuración](../../../product/app/metro.config.js), [cálculo](../../../product/app/scripts/metro-cache-version.cjs) y [pruebas](../../../product/app/scripts/metro-cache-version.test.mjs). La aplicación mantiene el selector de [entrada](E-463-entrada-conectada.md). Sin cambio de pantallas, almacenes o permisos del servidor.

## Ensayo local

Con Expo en Windows y un directorio temporal común, exporté en orden con y sin invitada. En la versión anterior el JavaScript resultó idéntico y [Edge](../../../product/app/scripts/test-connected-entry-117.mjs) falló al encontrar «Seguir sin cuenta» en la instalación restringida. Las exportaciones se hicieron sin limpiar Metro entre ejecuciones. Los datos fueron sintéticos.

Tras incorporar la configuración al identificador de Metro, pasaron en Edge la invitada, la restricción, el destino cruzado y el arranque anterior. La segunda compilación exigió iniciar sesión sin borrar la caché de la primera. Se repitieron los dos primeros tras corregir el caso de Windows. La web usa el mismo origen de su documento. En el paquete de Android del otro taller comprobé la presencia del nuevo destino y la ausencia de los valores del taller anterior.

| Plataforma y salida | Invitada | Restringida | Regreso |
| --- | --- | --- | --- |
| Web, JavaScript | 73F59991F794 | 6D99908808FA | 73F59991F794 |
| Android, JavaScript sin compilar a bytecode | 7C0B33EC4497 | 13E90F31E707 | 7C0B33EC4497 |

Huellas parciales SHA-256 del texto de JavaScript en las exportaciones de laboratorio. El otro taller recibió su propia identidad y el regreso a la configuración inicial reprodujo la huella original en web y Android. El análisis de Android corresponde al paquete JavaScript. La prueba física sigue aplazada.

## Revisión independiente y correcciones

Se encontró un fallo mayor en Windows. Un nombre de variable de invitada en minúsculas permitió repetir la misma salida con permisos distintos al usar un solo trabajador. La configuración actual rechaza la ambigüedad antes de transformar. Repetí la exportación y terminó con error sin mostrar valores. La prueba cubre el tratamiento diferente de Linux. También se corrigieron dos detalles menores, la verificación íntegra del prefijo de Expo y el texto de alcance. Segunda revisión independiente sin Blocker, Major ni Minor abiertos.

En Node pasaron las nueve pruebas de la caché y las existentes de instalación inválida. En total pasaron 1959 pruebas de aplicación y 52 de scripts. La advertencia NO_COLOR de los trabajadores de Expo se refiere al formato de consola. El constructor pasó 62 pruebas, OpenSpec 43 y Project OS dos comprobaciones. El doctor reportó 14 PASS, dos WARN por git.working-tree y debt.github, 13 SKIP y cero FAIL. La revisión de GitHub se realiza aparte.

## Reversión y límites

Si se mezclan destinos, detener la publicación. Volver a la configuración previa únicamente con TEMP y TMP diferentes por instalación y permiso y ejecutar `npm run export:web:local` desde product/app con la limpieza ya incluida. Para Android usar `npx --no-install expo export --platform android --clear` con el mismo aislamiento. Repetir la comprobación de identidad, servicio y acceso antes de distribuir. Se verificó el aislamiento anterior en #463 y el regreso a la configuración original en este ensayo.

Implementación y pruebas por DeepSeek V4.1 Flash 1214 vía OpenCode Go. Dirección y verificación independientes. Sin cuentas, claves reales en pruebas, servicios nuevos, compras, licencias nuevas, cambios de entorno remoto ni distribución.
