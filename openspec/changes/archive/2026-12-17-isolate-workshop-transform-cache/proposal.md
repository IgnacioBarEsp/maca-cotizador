## Why

En el ensayo de #463, exportaciones con la misma caché de Metro reutilizaron el acceso de invitada de otra compilación. Se validó con directorios temporales separados y limpieza. #445 separa las instalaciones, pero metro.config.js aún no distingue las variables públicas incorporadas al transformar.

## What Changes

- Separar las transformaciones de Metro según variante, identidad y variables públicas incorporadas a cada instalación. Mantener el comportamiento de exportación y las reglas de activación actuales.
- Probar en Node y repetir exportaciones sucesivas web y Android en una caché temporal común con datos sintéticos.

## Capabilities

### Modified Capabilities

- `release-pipeline` separa transformaciones por configuración.

## Impact

[#465](https://github.com/IgnacioBarEsp/maca-cotizador/issues/465). Acceso de invitada accidental, envío al destino anterior, exposición de valores o divergencias entre web y Android. Fuera de alcance. Cambiar pantallas, permisos de servidor, credenciales o activación, publicar artefactos o instalar en teléfono.
