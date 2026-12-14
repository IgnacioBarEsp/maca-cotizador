# TL;DR: importar listas .xlsx en «Cargar desde Excel»

## Intención
Que la florista cargue su lista de precios en .xlsx tal como la tiene, sin pasarla a CSV, y vea en la vista previa qué columnas se leyeron y cuáles se dejaron fuera, con motivos sin nombres internos (#261, P-23 B).

## Límite
Lectura local con read-excel-file 9.3.25 (MIT), sin red. Guardas: 8 MB, 5000 filas y 256 entradas; .xlsb, archivos dañados o protegidos se rechazan con un texto claro. Sin datos ni migraciones; el rollback es revertir el PR. TalkBack y S21: SKIP, en #254.
