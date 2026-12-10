# 11 Galería de variantes

Issue [#227](https://github.com/IgnacioBarEsp/maca-cotizador/issues/227), 9 de diciembre de 2026.

Las elecciones de diseño ya no esperan a Ignacio. Ahora se ven y se cambian en cualquier momento. Cada pantalla tiene un número fijo (P-NN), sus variantes, cuál se eligió, quién la eligió, por qué y en qué estado está. El paso 3 de [08](08-protocolo-de-diseno.md) remite aquí.

## Cómo se usa

- **Quién elige.**
  - Por defecto elige el agente, por delegación: la variante recomendada, después de las cuatro preguntas de 08 y de una crítica externa (Gemini, Codex o kimi).
  - Si Ignacio ya eligió, manda su elección.
- **Cómo la cambia Ignacio.** Escribe, cuando quiera y desde donde esté, algo como «P-05: mejor la C». El cambio pasa al frente de la fila de trabajo. La fila de esa pantalla se actualiza y se programa la variante nueva.
- **Variantes.** Cada pantalla tiene sus variantes con letra, A, B, C o D, en el orden en que se dibujaron. La A es siempre la de la casa.
- **Dónde se ven.**
  - Las capturas, a 360 × 800 y con datos ficticios, están en `docs/residencia/private/diseno/galeria/P-NN/`. Esa carpeta está ignorada, como todos los prototipos.
  - El orquestador publica la misma galería como artifact privado, «Galería de diseño MACA», para verla en el teléfono, y manda la hoja de contacto de cada decisión al chat.
- **El archivo de un change `ui`** cita el número de galería en su «Revisión visual». El gate rechaza una elección por delegación sin número.
- **Estados:**
  - prototipo;
  - programada;
  - fusionada;
  - cambiada por Ignacio (con la variante anterior).

## Pantallas

| P | Pantalla y flujo | Variantes | Elegida | Quién y por qué | Críticas externas | Regla que rompe | Estado |
|---|---|---|---|---|---|---|---|
| — | Aún no hay pantallas registradas. La primera será el detalle del pedido (F-08 y F-09, [10 Flujos](10-flujos.md#los-5-flujos-que-más-cuestan)). | — | — | — | — | — | — |
