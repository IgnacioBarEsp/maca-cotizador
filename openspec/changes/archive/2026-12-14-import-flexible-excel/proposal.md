# Importar listas de insumos desde Excel

## TLDR

Elegir un .xlsx desde «Cargar desde Excel» y revisar la primera hoja en el plan que ya usa el CSV. Los encabezados de Excel admiten alias y columnas reordenadas. [Issue #261](https://github.com/IgnacioBarEsp/maca-cotizador/issues/261)

## Alcance

- Selector nativo y web, lectura local y revisión de insumos con fila de origen.
- Una frase si el archivo es binario, está dañado o protegido, o rebasa un límite.
- Superficies `ui`, `library-cli` y `documentation`.

## No objetivos

- Excel antiguo (.xls), Excel binario (.xlsb), varias tablas por hoja, pedidos o clientas.

## Reversión

Revertir el PR. Sin migraciones ni cambios en el esquema de datos.
