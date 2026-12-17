# Base de trabajo

El dominio de #48 calcula el monto usando una receta multiplicada, ordena por cercanía al precio base y muestra el cobro de la última cotización aceptada. #474 admite recetas propias por tamaño. El HTML v1.17 ordena por sugerencia descendente, limita la cercanía a tres opciones si ninguna cabe y diferencia lo que falta al mínimo de lo que cuesta abrir a la referencia normal.

[Dominio de presupuesto](../../../../product/shared/src/domain/budget.ts), [precio por tamaño](../../../../product/shared/src/domain/bouquet-size117.ts), [motor exacto](../../../../product/shared/src/domain/pricing.ts), [especificación vigente](../../../../openspec/specs/product-quoting/spec.md) y [regresión del editor](../../../../product/app/src/quote/budget.test.ts). Mantener la ruta actual de #48. El nuevo cálculo recibe únicamente el catálogo y ventas que el anfitrión ya autorizó para su sesión.
