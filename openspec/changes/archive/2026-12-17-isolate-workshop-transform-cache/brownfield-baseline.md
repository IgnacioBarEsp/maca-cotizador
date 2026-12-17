# Base de trabajo

En el ensayo de #463, exportaciones con la misma caché de Metro reutilizaron el acceso de invitada de otra compilación. Se validó con directorios temporales separados y limpieza. #445 separa las instalaciones, pero metro.config.js aún no distingue las variables públicas incorporadas al transformar.

[Metro](../../../../product/app/metro.config.js) ajusta fuentes y módulos compartidos. [Expo](../../../../product/app/app.config.js) valida la instalación. El selector de [entrada](../../../../product/app/src/shell/entryPolicy117.ts) consume valores que el transformador inserta al compilar. La identidad del paquete por sí sola no invalida los módulos de la autorización para invitada.

En b7b475d0 se exportó primero con invitada y después restringido a la misma instalación temporal. El JavaScript tuvo la misma huella en ambas salidas. En [#463](../../../../docs/residencia/evidence/E-463-entrada-conectada.md) se verificaron por separado con cachés independientes.
