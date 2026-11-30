# TL;DR: «Más» pasa a «Ajustes» y la app se ordena

## Intención

Que cada cosa de la app viva en un solo lugar y se entienda sin que nadie la explique. Ignacio aprobó el prototipo v4 el 29 de noviembre de 2026. Su diagnóstico: el problema no era visual sino de orden. «Más» mezclaba destinos y no decía para qué servía cada entrada.

## Enfoque

- **Barra de 5 pestañas:** Cotizar · Pedidos · Clientes · Catálogo · Ajustes. La palabra «Más» desaparece.
- **Cada destino en un solo lugar:**
  - Clientes pasa a su propia pestaña, con su función actual. Su rediseño completo va en #134.
  - «Cargar mi lista de Excel» pasa a Catálogo como «Cargar desde Excel», en un menú «⋯».
  - Ajustes no repite nada de Catálogo.
- **Ajustes se explica con datos reales.** Cada entrada lleva el dato que dice para qué sirve, en el estilo 1B aprobado:
  - Precios y descuentos: «$200 de costo → $500»;
  - Reglas de tus cotizaciones: «Vigencia 10 días · anticipo 50 %»;
  - Preferencias;
  - Tu cuenta y este teléfono;
  - Ayuda.
- **Nombres nuevos:** «Mis precios» pasa a «Precios y descuentos» y «Este teléfono y tu cuenta» a «Tu cuenta y este teléfono». La vigencia y el anticipo salen de Mis precios a su propia pantalla.
- **Preferencias, guardadas solo en este teléfono:** vibración, avisos de pedidos y movimiento («Igual que el teléfono» o «Reducido»). Se respetan en toda la app y se conservan al reiniciar.
- **Reglas visuales:** las pantallas nuevas siguen el contrato visual y las reglas anti-slop. La prueba de contrato las vigila.

## Límite

No incluye:
- el rediseño de Precios y descuentos (#121) ni el de Clientes y sus datos nuevos (#134);
- Fechas especiales (#135), modo oscuro (#136) ni el onboarding general (#137);
- el movimiento y los hápticos de toda la app (#127) ni los sonidos (#116);
- cambios del Worker ni del modelo compartido.
