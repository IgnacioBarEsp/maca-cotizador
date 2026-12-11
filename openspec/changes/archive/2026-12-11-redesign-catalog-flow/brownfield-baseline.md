# Línea base

En `main` (`f4652ee`), Catálogo (`product/app/src/ui/CatalogScreen.tsx`) muestra al final de cada cuadrícula «Cargar desde Excel ›», que abre `ImportScreen` en el paso 1 de 3 con una cinta: «Elegir archivo CSV» o pegar celdas y «Revisar el plan»; el paso 2 muestra «Se leyeron 12 filas…» con «Continuar a la carga»; el paso 3 pide «Cargar ahora». Al terminar vuelve a Catálogo › Ramos con un texto («Se cargaron 11 flores e insumos. 1 fila quedó por corregir.»): lo nuevo se mezcla en orden alfabético, sin marca, y la fila fallida no tiene acción. Una fila sin precio se explicaba como «precio «» no válido».

En la ficha del ramo (`RamoScreen.tsx`), el pie fijo dice «Cotizar este ramo» solo sin cambios; con cambios dice «Guardar ramo» y cotizar desaparece. El registro de flujos mide F-11 en 8 · 21 toques sin casos descritos y F-11b en 3.

No cambian el formato del CSV, el paquete del catálogo completo, la recuperación «Corrige el archivo en Excel», la protección contra lecturas tardías, el Worker ni el esquema.
