## Context

El dominio de #48 calcula el monto usando una receta multiplicada, ordena por cercanía al precio base y muestra el cobro de la última cotización aceptada. #474 admite recetas propias por tamaño. El HTML v1.17 ordena por sugerencia descendente, limita la cercanía a tres opciones si ninguna cabe y diferencia lo que falta al mínimo de lo que cuesta abrir a la referencia normal.

## Goals / Non-Goals

Con un monto positivo se ofrecen todos los tamaños que alcanzan el mínimo normal, incluso si el precio sugerido queda por debajo del presupuesto. Se ordenan de mayor a menor sugerencia y se conserva el orden de origen al empatar. Si no cabe ningún tamaño, se devuelven como máximo los tres de menor mínimo regular y lo que falta para alcanzarlo. El editor recibe la referencia normal. Un ramo incompleto se excluye entero. La lectura conserva la identidad de ramo y tamaño, respeta temporada, excluye promociones automáticas y no toma como última venta un regalo, una cancelación ni una opción distinta de la aceptada. No se modifica el editor, el sincronizador ni la representación persistida.

## Decisions

Las referencias normales son las de la regla del taller, sin promociones no elegidas. Usar el primer valor regular para sugerir, como en la galería de #474. Si cabe, limitarlo al presupuesto. Si no cabe, abrir por el primer precio regular y mostrar la diferencia hasta el mínimo. Calcular ambas magnitudes en centavos con las líneas ya proyectadas. Conservar el orden del catálogo en empates. Consultar únicamente las líneas efectivamente aceptadas de pedidos válidos del taller por identificador de ramo y tamaño, aunque cambie el nombre.

## Risks / Trade-offs

Sugerir por debajo de la regla normal, comparar importes redondeados en distinto orden, usar la última consulta como venta o confundir tamaño con opción de cotización. Comprobar montos exactos, temporada y promociones, tamaños ausentes, referencias inválidas, cambios de disponibilidad y ventas anuladas.

## Migration Plan

Retirar el lector de presupuesto y sus pruebas en un PR. Ante una sugerencia incorrecta, mantener el recorrido vigente. Verificar el contrato anterior y las entradas antes y después de la consulta.
