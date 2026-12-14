# 11 · Protocolo de pruebas de usabilidad con las floristas

Issue [#63](https://github.com/IgnacioBarEsp/maca-cotizador/issues/63), criterio CA-CAP-02 ([11-acceptance-criteria](../11-acceptance-criteria.md)). Para el piloto del miércoles 16 de diciembre de 2026 con Mayra y Stephanie, con la app v0.4.0 o posterior. Este protocolo es para **las floristas**. El [guion del S21](10%20GUION%20S21.md) es el QA técnico de Ignacio y no se repite aquí. Los flujos salen de [10-flujos](../ux/10-flujos.md); los nombres de pantallas y botones salen del código (`product/app/src/ui`).

## 1. Objetivo y qué se mide

**Objetivo.** Ver si cada florista puede cotizar, modificar, compartir y apartar un pedido con la app, sin ayuda, y dónde se traba. Se prueba la app, no a la florista.

**Sin cronómetro (D-052).** El cronometraje se canceló el 11 de diciembre de 2026. No se toma el tiempo de ninguna tarea. Solo hay un límite de 30 minutos para toda la sesión, que vigila el facilitador.

**Qué se registra, por tarea:**
- **Resultado:** `Sola` (lo logró sin ayuda), `Con ayuda` (lo logró tras una ayuda) o `No` (no lo logró o se rindió).
- **Ayudas pedidas** o dadas, y de qué nivel.
- **Errores:** toques en un lugar equivocado, pantallas a las que entró sin querer, acciones que tuvo que deshacer.
- **Frases textuales** que dice, entre comillas.

**Al final:** 3 preguntas de una escala SUS corta (sección 5) y una pregunta abierta. La S2 mide lo que D-052 dejó pendiente: si cotizar con la app les pesa menos que con la hoja. Sin uso real, la tesis no lo da por demostrado.

## 2. Preparación (Ignacio, antes de la sesión)

- [ ] Teléfono de la florista (o su tablet, si la usa) con la app instalada. Antes de cualquier reinstalación, «Guardar todo ahora» en Ajustes › Cuenta.
- [ ] **Datos ficticios:** una «Clienta de prueba», ramos del catálogo y precios del seed. Nada de clientas reales.
- [ ] Una cotización ya **aceptada** de prueba y un pedido con **anticipo** de prueba, por si una tarea se atora y hay que seguir con la siguiente.
- [ ] Hojas de registro impresas (sección 5), una por florista, y un lápiz.
- [ ] WhatsApp con un chat propio de prueba (no una clienta).
- [ ] Mismo orden de tareas para las dos. Una florista a la vez, sin que la otra mire.

## 3. Tareas (6)

Se leen en voz alta, una por una, como las diría una clienta. **No se dice qué botón tocar** ni el nombre de la pantalla. La columna «Éxito» es lo que el facilitador observa; la ruta esperada es solo para él y no se muestra.

| # | Escenario que se lee a la florista | Flujo | Éxito (observable) | Ruta esperada (solo facilitador) |
|---|---|---|---|---|
| T1 | «Una clienta te escribe por WhatsApp: quiere un ramo de rosas para el viernes y te pide el precio. Prepara la cotización para la Clienta de prueba con uno de tus ramos.» | F-01, F-02 | Aparece la tarjeta de cotización con un ramo, un precio final y el nombre de la clienta. | Cotizar › «Desde un ramo» › ramo › «Ajustar la cotización» › «Para» › «Ver tarjeta» |
| T2 | «La clienta dice que es mucho. Quítale una flor al ramo y deja el precio final en el número que tú quieras.» | F-02 | La receta tiene una flor menos y el precio final cambió y quedó escrito. Si quita la flor equivocada y la recupera, cuenta como error, no como fallo. | «Quitar» (con «Deshacer»), o − y +, y el campo de precio final |
| T3 | «Mándale la cotización a la clienta (a tu chat de prueba). Cuando vuelvas, dime en qué estado quedó.» | F-05 | El mensaje y la imagen llegaron al chat de prueba, y ella dice que la cotización quedó por responder o enviada. | «Enviar» › WhatsApp › volver; «Por responder» |
| T4 | «La clienta contestó que sí y quiere que se la lleven el viernes. Aparta el pedido.» | F-05, F-06 | Existe un pedido con la fecha elegida y la cotización figura como aceptada. | «Ya aceptó» › «Apartar el pedido» › fecha › «Confirmar pedido» |
| T5 | «La clienta mandó su anticipo. Anótalo en el pedido y dime cuánto falta por pagar.» | F-07 | El pago quedó guardado y ella dice el saldo correcto. | Detalle del pedido › «Guardar anticipo» o «Guardar pago» › saldo |
| T6 | «Ya es viernes y entregaste el ramo; la clienta te pagó lo que faltaba. Deja el pedido como entregado y sin deuda. Ojo: por error anotaste dos veces el mismo anticipo; deja los pagos como debieron quedar.» | F-07, F-09 | El pedido figura entregado, el saldo está en cero y el anticipo repetido quedó anulado (en el historial se ve el pago original y su anulación; el resto de pagos sigue). | Detalle del pedido › «Ver pagos» › «Anular pago» del pago repetido › «Confirmar anulación» › «Anotar pago adicional» › «Liquidar restante» › «Guardar pago» › «Marcar entregado» › «Confirmar entrega». Si liquida antes de anular, el saldo reaparece: cuenta como error y debe liquidar de nuevo.

**Opcional (solo si sobran minutos):** «¿Qué pedidos tienes hoy?» (pestaña Pedidos, F-08). Si hay un recién llegado en la sesión, esa persona hace T1 a T3 como prueba del recién llegado de [#144](https://github.com/IgnacioBarEsp/maca-cotizador/issues/144).

Para T5 y T6 el pedido sale de T4. Si T4 fracasó, el facilitador abre el pedido de prueba y lo anota. **Preparación de T6 (antes de leerla):** en el pedido de prueba, con T5 hecha, el facilitador anota un segundo anticipo igual al de T5 («Anotar anticipo» › «Guardar anticipo»), de modo que el historial muestre dos pagos idénticos y quede un saldo pendiente. Si T5 no se hizo, anota él ambos anticipos. T6 no depende de que ella los haya anotado.

## 4. Guion del facilitador

**Duración (máximo 30 min por florista):**

| Bloque | Minutos |
|---|---|
| Bienvenida, consentimiento y práctica de «pensar en voz alta» | 4 |
| T1 a T6 (unos 3 por tarea) | 18 |
| Preguntas finales (escala corta y abierta) | 4 |
| Cierre y agradecimiento | 2 |
| Margen | 2 |

Si la sesión se alarga, se salta T6. No se apura a la florista.

**Qué decir al empezar (palabras sugeridas):**
- «Gracias por ayudarme. Estamos probando la app, no a ti. Si algo no se entiende, es culpa de la app y me sirve saberlo.»
- «Te voy a leer unas situaciones como si fueran de una clienta. Hazlas como lo harías tú.»
- «Piensa en voz alta: di lo que buscas, lo que esperabas y lo que te confunde. Yo no voy a contestarte, solo a apuntar.»
- «Puedes parar cuando quieras. Si una tarea no sale, no pasa nada: pasamos a la siguiente.»
- Práctica: «Dime en voz alta cómo abrirías la cámara de tu teléfono.»

**Qué decir mientras trabaja:**
- Si calla: «¿Qué estás pensando?» o «¿Qué esperabas que pasara?».
- Si pregunta «¿lo toco aquí?»: «¿Tú qué harías?».
- Si dice que terminó: «¿Cómo sabes que quedó?».

**Qué no hacer:**
- No decir el nombre de un botón ni de una pantalla, ni señalar con el dedo.
- No explicar la app ni defenderla. No decir «no, ahí no».
- No corregirla ni completar la tarea por ella.
- No tomar el tiempo ni mencionarlo.

**Ayudas, en este orden (se anota cada una):**
1. **Nivel 1:** repetir el escenario con otras palabras.
2. **Nivel 2:** una pista sobre dónde mirar («¿Qué pestaña crees que sirve para esto?»), sin decir el botón.
3. **Nivel 3:** decirle qué tocar. La tarea cuenta como `Con ayuda`.
4. Si ella dice que no puede o se rinde: se anota `No`, se le dice «gracias, esa parte es de la app» y se pasa a la siguiente. El camino se le muestra al final, solo si lo pide.

## 5. Hoja de registro (una por florista)

Florista: ________ (solo nombre de pila) · Fecha: ________ · Teléfono o tablet: ________ · Versión de la app (Ajustes › Ayuda): ________ · Facilitador: ________

Consentimiento verbal dado: Sí / No · Anotado por: ________

| Tarea | Resultado (Sola / Con ayuda / No) | Ayudas (nivel 1, 2 o 3 y cuál) | Errores (qué y dónde) | Frases textuales | Pantalla del tropiezo | Severidad (0 a 3) |
|---|---|---|---|---|---|---|
| T1 Cotizar un ramo | | | | | | |
| T2 Quitar una flor y fijar precio | | | | | | |
| T3 Enviar por WhatsApp | | | | | | |
| T4 Apartar el pedido | | | | | | |
| T5 Anotar el anticipo | | | | | | |
| T6 Entregar y anular un pago | | | | | | |
| Opcional: pedidos de hoy | | | | | | |

**Escala corta (de 1 a 5; 1 = nada de acuerdo, 5 = totalmente de acuerdo):**

| # | Frase | 1 a 5 |
|---|---|---|
| S1 | «Me imagino usando la app seguido para cotizar.» | |
| S2 | «Cotizar con la app me pesa menos que con mi hoja.» (la pregunta pendiente de D-052) | |
| S3 | «Me sentí segura de lo que tocaba.» | |

**Abierta:** «¿Qué fue lo más molesto? ¿Qué cambiarías primero?» → ______________________

## 6. Consentimiento y privacidad

- **Consentimiento verbal**, antes de empezar: «Voy a apuntar lo que haces y lo que dices para mejorar la app. No uso tu apellido ni datos de tus clientas. Puedes parar cuando quieras.» Se anota en la hoja si lo dio (Sí o No). Si dice que no, no se hace la sesión.
- **Sin grabar caras ni voz.** No se graba video ni audio de las personas.
- **Sin datos de clientas reales.** Toda la sesión usa la «Clienta de prueba» y el catálogo de QA. Si aparece un dato real sin querer, esa captura se descarta.
- **Capturas:** solo de pantalla, con datos ficticios, y solo del tropiezo. Se guardan **solo en la carpeta privada ignorada** `docs/residencia/private/` (aquí solo se nombra; no se abre ni se sube), en una subcarpeta con la fecha. Nada de esto se versiona.
- **La hoja** lleva solo el nombre de pila. Lo que se publica en `docs/residencia/evidence/` es un resumen sin nombres ni datos de clientas.

## 7. De los hallazgos a los issues

Al terminar el día, el facilitador junta las hojas de las dos floristas y pasa cada fila con problema a un hallazgo, antes de abrir issues.

**Severidad (la de la hoja):**

| Nivel | Qué significa | Qué se hace |
|---|---|---|
| 3 Bloqueo | Una florista no pudo (`No`), o ambas necesitaron ayuda de nivel 3. | Un issue por hallazgo, prioridad alta; se arregla antes de entregar. |
| 2 Grave | `Con ayuda` en una florista, o un error que la hizo perder trabajo. | Un issue por hallazgo, prioridad media. |
| 1 Leve | Dudó o tocó mal pero se corrigió sola. | Se agrupan varios en un solo issue. |
| 0 Sugerencia | No se trabó; solo comenta algo que cambiaría. | Una línea en la lista del issue de seguimiento. |

**Cada issue lleva:** tarea (T1 a T6), flujo (F-xx), pantalla y botón con el nombre del código, qué pasó, la frase textual, severidad y si le pasó a una o a las dos. Sin nombres de clientas ni capturas con datos reales. Se enlaza a #63 y, si toca una pantalla, pasa por el protocolo de diseño ([08](../ux/08-protocolo-de-diseno.md)).

**Cierre en #63:** una tabla con las 6 tareas y cuántas se lograron `Sola`, `Con ayuda` o `No`, los hallazgos por severidad y el promedio de S1 a S3. Un SKIP nunca cuenta como logrado. La prueba no mide tiempos (D-052).
