# Resultados (#66) · ronda 1

Prototipo: [prototipo-resultados-66.html](prototipo-resultados-66.html). Capturas 360 × 800: [A](resultados-66-ronda1-a.png), [B](resultados-66-ronda1-b.png), [C](resultados-66-ronda1-c.png).
Estados (pocos datos, vacío, 200 %): `resultados-66-ronda1-{a,b,c}-{pocos,vacio,200}.png`; hoja de C: [c-hoja](resultados-66-ronda1-c-hoja.png).
Flujo: F-19 en [10-flujos](../10-flujos.md). Solo cifras ficticias.

## Datos y límites

- Hay: `QUOTE_STATUSES` (borrador, enviada, aceptada, rechazada, cancelada), `ORDER_STATES` (7) con `StateChange`, `sentAt`/`createdAt`, `seasonApplied`, fechas especiales.
- No hay: reportes agregados ni tiempo de cotizar (D-052). La pantalla no lo muestra.
- Las 7 estados se agrupan en 5 filas de florista: Por apartar (`pendiente_anticipo`), Apartados (`confirmado`), En preparación (`en_produccion`, `listo`, `en_camino`), Entregados, Cancelados. Agrupar es supuesto mío.
- «Vendido» suma pedidos no cancelados (incluye Por apartar): supuesto; solo MACA puede decir si cuenta lo pagado o lo apartado.
- «Temporada» = rango de fechas por `createdAt` del pedido; `seasonApplied` no basta (solo marca el factor de precio). Supuesto.
- Con menos de 10 cotizaciones enviadas no se muestra porcentaje.
- Modelo mental (3 líneas, sin fuente verificada): la florista piensa «¿cómo me fue en febrero?»; cuenta pedidos, no estados técnicos; compara temporada contra temporada de memoria.
- Sin moño: no es Ajustes/Ayuda/Preferencias/Reglas (tabla 3).

## A · Temporada con filas de check, lectura de arriba abajo

Tres filas con check eligen la temporada (siempre visibles); debajo, lo vendido (cifra grande), los pedidos por estado y la frase de cotizaciones.
1. Huecos y acciones lejos: no hay acciones; el selector pesa 144 px antes del dato y en la captura normal el contenido pasa 31 px (se desplaza).
2. Patrón fuera de alcance: no. «Fila con check» elige una entre pocas; divisores con 5 filas.
3. Símbolo con dos significados: no. El check solo elige; «›» de «Elegir fechas» solo lleva.
4. Familia: sí (crema plana, serif nombra, sans dice).
Rompe: ninguna. Riesgo: el protagonista (rule 1) baja bajo el selector; «Otra» abre una captura de 2 fechas que no está dibujada.
Recomendación: viable, 2.ª opción.

## B · Pestañas de temporada y tres preguntas con cifra

Pestañas arriba (1 toque, sin hoja); tres bloques con pregunta en serif: «¿Cuánto vendí?», «¿En qué va cada pedido?», «¿Cuántas cotizaciones aceptaron?», con barras finas.
1. Huecos: no; las tres respuestas caben en una vista. El 200 % crece a 1379 px y se lee entero.
2. Patrón fuera de alcance: sí. Las pestañas y las barras proporcionales no están en 08; la barra se parece al listón de conversión, que es solo de la ficha de la clienta.
3. Símbolo doble: la barra dice «proporción», pero en cotizaciones dice «% aceptado» y en pedidos «peso relativo» (mide distinto en cada bloque).
4. Familia: parcial; las barras y las preguntas lo alejan de Clientes y Precios.
Rompe: reglas 2 (adorno/forma nueva) y 6 (un símbolo, un significado); patrón del listón. El dorado del subrayado de pestaña marca «elegido» (regla 5, cumple).
Recomendación: la más clara para quien no sabe de datos, pero la más cara en reglas; mantener como respaldo si la crítica externa la prefiere.

## C · Una frase de resumen, temporada en hoja y filas que llevan al detalle

Título con la temporada como fila editable («San Valentín ▾ · fechas»); una hoja corta con check cambia de temporada. La frase serif resume vendido y cotizaciones; cada fila de estado lleva a Pedidos filtrado.
1. Huecos: no, pero el pie queda vacío (cabe todo con aire); las filas «›» mandan a otra pantalla para trabajo largo (regla 9, cumple).
2. Patrón fuera de alcance: la hoja corta es para capturar 2 a 4 datos y aquí solo elige una (borde); el subrayado de la fila de temporada es de «editable» (regla 7: se usa para algo que se cambia seguido, aceptable).
3. Símbolo doble: «›» y «▾» distintos y de un solo sentido; el subrayado de «editable» y el check no se mezclan.
4. Familia: sí, la más cercana a Clientes (filas con «›»).
Rompe: ninguna de forma clara; roza regla 8 (la frase repite las cifras de abajo: «19» dos veces).
Riesgo: filtrar Pedidos por estado y temporada requiere una vista nueva en Pedidos (más alcance que A y B).
Recomendación: **C** por familia y por llevar del número al trabajo; si el filtro de Pedidos es demasiado, **A** sin hoja.

## Para la crítica externa

1. ¿«Vendido» debe contar solo lo pagado?
2. ¿La repetición de cifras en C (frase y fila) es redundante o ayuda a una lectora sin datos?
3. ¿Las barras de B justifican romper la regla 6?
Pendiente de elegir: P-NN en [11-galeria](../11-galeria.md) (no se editó aquí).

## Ronda 2 · C2 (elegida por delegación a partir de C)

Prototipo: C2 en [prototipo-resultados-66.html](prototipo-resultados-66.html) (A, B y C siguen). Capturas 360 × 800: [normal](resultados-66-ronda2-c2.png), [pocos datos](resultados-66-ronda2-pocos.png), [vacío](resultados-66-ronda2-vacio.png), [200 %](resultados-66-ronda2-200.png), [«Otra»](resultados-66-ronda2-otra.png), [entrada en Pedidos](resultados-66-ronda2-entrada.png). Solo cifras ficticias.

Cambios por la crítica externa:
1. Cifra grande «$41,850 · 22 pedidos» bajo la temporada, en lugar de la frase.
2. Preguntas como h2: «¿Cuánto vendí?», «¿Cómo van los pedidos?», «¿Cuántas cotizaciones se aceptaron?».
3. «19 de 31 enviadas»: fracción primero; porcentaje solo con 10 o más enviadas.
4. «Vendido» cuenta desde Apartados; Por apartar va aparte: «$3,200 por apartar».
5. Temporada por fecha de entrega (antes: creación); la pantalla lo dice al pie.
6. Con texto al 200 % la temporada y sus fechas se apilan.
7. Filas legibles para lector de pantalla: «Por apartar, 2 pedidos, ver»; « › » y « ▾ » con `aria-hidden`.
8. «Otra» dibujada: hoja con «Entregas desde» y «Hasta» y «Listo».
9. Entrada movida a Pedidos: fila «Resultados de San Valentín ›». F-19 y `registry.ts` ahora salen de Pedidos (2 toques, 6 en el caso largo).

Límites: el prototipo no prueba lector de pantalla real (solo `aria-label`); el filtro de Pedidos por estado y temporada sigue siendo vista nueva. Pendiente: registrar C2 en [11-galeria](../11-galeria.md) (no se editó aquí).
