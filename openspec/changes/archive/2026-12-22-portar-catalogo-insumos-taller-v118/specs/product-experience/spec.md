## ADDED Requirements

### Requirement: Pantallas F13 del taller v1.18 con estados, temas y accesibilidad

La Web del taller SHALL portar Flores e insumos, la ficha de materia, «En el taller» y Compras al canon P-134 con los roles y tokens del kit v1.18 en día y noche, tipografía Caslon/Libre Franklin, rejilla de espaciado de 4 px, radios efectivos 10/14/18/24, margen de 20 px, objetivos táctiles de 48 px, sin píldoras en la web del taller y con contraste de texto >=4.5:1 e indicadores >=3:1. Las pantallas SHALL reflow sin corte ni desbordamiento horizontal a 360×800, 390×844 y 1280×850, al 200 % de texto, con teclado y foco visible, y con movimiento de 120/180/220/260 ms o reducido conservando señales estáticas. Las hojas y paneles SHALL nacer del control que los abre, cerrarse con Escape, volver y acción explícita, y devolver el foco al control de origen; los avisos breves SHALL ser anunciados y las acciones destructivas o que cambian dinero SHALL conservar confirmación o Deshacer.

#### Scenario: Recorrido F13 en teléfono de día y de noche
- **WHEN** la florista recorre Flores e insumos, la ficha, «En el taller» y Compras a 360×800 y 390×844 con tema de día y de noche
- **THEN** cada pantalla usa los roles, letras y medidas del canon, no hay desbordamiento horizontal ni texto cortado y los estados vacíos, de carga y de error se ven dibujados y explican qué hacer

#### Scenario: Texto al 200 % y teclado
- **WHEN** se recorre F13 a 360 px con el texto al 200 % y solo con teclado
- **THEN** todos los campos, botones y el foco son alcanzables y legibles, las hojas permiten desplazarse por dentro y el foco vuelve al control que las abrió al cerrar

#### Scenario: Movimiento reducido
- **WHEN** el sistema o la preferencia guardada pide movimiento reducido
- **THEN** los cambios de cubeta, avisos y transiciones se muestran sin animación pero conservan la palabra, el nivel y el aviso de faltante

#### Scenario: Sin conexión o rechazo en F13
- **WHEN** se guarda un material o un conteo sin conexión o el taller rechaza la escritura
- **THEN** la pantalla conserva lo escrito, explica la causa junto al dato y permite reintentar sin duplicar el cambio

### Requirement: Pantallas F14 del taller v1.18: Administrar ramos y receta de libreta

La Web del taller SHALL portar Administrar ramos, ficha y edición al canon P-134: tarjetas con la misma forma que Cotizar, buscador con acción «Por flor», segmento horizontal Todos/Favoritos/Por revisar, receta como hoja de libreta con el dibujo en el margen, tarjetas dibujadas de tamaño con precio y estado de venta, acciones bajo el tamaño elegido y «+ Tamaño» en la misma tarjeta, y panel «Añadir flores e insumos» lateral/derecho con agrupación por tipo, contador por toque y −/+. La pantalla SHALL cumplir los mínimos de 08 v2 (48 px, 20 px, contraste, 200 %, foco, día/noche, movimiento reducido) y SHALL conservar el estado del borrador, las recetas previas y las cotizaciones/pedidos ante error, rechazo, salida o cambio de tema.

#### Scenario: Recorrido F14 en teléfono y escritorio
- **WHEN** la florista abre Administrar ramos, edita un ramo, cambia un tamaño, añade flores y guarda a 360×800, 390×844 y 1280×850 en día y noche
- **THEN** las tarjetas, la libreta, las tarjetas de tamaño y el panel lateral usan el canon P-134, no hay desbordamiento horizontal y las acciones quedan junto al dato que mueven

#### Scenario: Panel de flores con foco y teclado
- **WHEN** la florista abre «Añadir flores e insumos» con teclado, busca, suma, corrige y pulsa Listo o Escape
- **THEN** el foco permanece dentro del panel mientras está abierto, el panel no se cierra al sumar, y al cerrar vuelve a «Añadir flores e insumos» resaltando los renglones añadidos

#### Scenario: Salir con cambios o error de foto
- **WHEN** la florista intenta salir con cambios sin guardar o falla la foto
- **THEN** se conserva el borrador, la confirmación de descarte nace del control de salida y devuelve el foco al cerrarlo o al seguir editando

#### Scenario: Acciones reversibles de tamaño
- **WHEN** la florista oculta un tamaño o quita una línea/tamaño permitido
- **THEN** la acción ofrece Deshacer en el aviso o en la confirmación de la casa, se anuncia al lector de pantalla y no se pierde la receta original al revertir

### Requirement: Flujos F11/F13/F14/F20 con tira, toques medidos y reversión

La Web del taller SHALL registrar en `docs/residencia/ux/10-flujos.md` y `product/app/src/flows/registry.ts` la tira de pasos y los toques medidos de F11 (catálogo/insumos), F13 (conteo y Compras), F14 (Administrar ramos) y F20 (Compras) antes de implementar las pantallas, incluyendo para cada paso la pantalla, la acción, su lugar (dato, hoja o pantalla) y el resultado. Toda acción nueva que borre, oculte o cambie el modo de descuento SHALL declarar si es reversible o pide confirmación, conservar Deshacer para lo reversible y mantener `npx vitest run src/flows` en verde; los toques publicados solo podrán provenir de recorridos automatizados reales, no estimados sin medir.

#### Scenario: Se revisa la tira antes de codificar
- **WHEN** se abre `10-flujos.md` y `flows/registry.ts` antes de implementar F13/F14
- **THEN** existen las filas de tira con pantalla, acción, lugar y resultado, los toques usual y largo están marcados como medidos en Edge y las acciones nuevas declaran su reversión

#### Scenario: Una acción reversible nueva
- **WHEN** se implementa ocultar un tamaño, guardar existencias o cambiar el modo de descuento
- **THEN** la prueba de flujos reconoce el verbo o la acción con su mecanismo de Deshacer/confirmación y falla si falta la reversión

#### Scenario: Los toques no coinciden con el prototipo
- **WHEN** el recorrido automatizado en Edge mide un número de toques distinto del objetivo de diseño
- **THEN** se corrige la tira o el flujo en el change y se registra el número real, sin declarar PASS con un número no medido
