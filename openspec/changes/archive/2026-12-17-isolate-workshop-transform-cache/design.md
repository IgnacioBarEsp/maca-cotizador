## Context

La verificación de la instalación ocurre antes de transformar el programa. Metro usa cacheVersion en su clave global. Se conservará el prefijo de Expo.

## Goals / Non-Goals

Reutilizar trabajo solo dentro de la misma configuración.

Quedan fuera de alcance las siguientes acciones. Cambiar pantallas, permisos de servidor, credenciales o activación, publicar artefactos o instalar en teléfono.

## Decisions

Incorporar una huella determinista de las variables públicas de Expo, la variante y la identidad de instalación, sin incluir secretos privados. Mantener --clear en las exportaciones existentes. En Windows se rechazan nombres de configuración con mayúsculas ambiguas antes de que Expo distribuya el trabajo. En Linux se respeta la identidad exacta. La limpieza sola deja expuestas las ejecuciones simultáneas.

## Risks / Trade-offs

Una configuración nueva exige transformar de nuevo. Comprobar salidas sucesivas en la misma carpeta temporal, denegación, regreso y ausencia de valores en la identidad de caché. Sin dependencias nuevas.

## Migration Plan

Retirar la configuración nueva y exigir compilaciones con cachés temporales aisladas y limpieza. Identidad mezclada, inestabilidad de compilación o fallo en la selección de acceso. Verificar los artefactos con destinos sintéticos antes de admitir una nueva compilación.
