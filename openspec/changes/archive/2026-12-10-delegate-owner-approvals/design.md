## Contexto

#216 dejó una sola fuente de diseño (08) y un gate que pide la elección de Ignacio. Eso funciona cuando él está; si no está, el rediseño de decenas de pantallas se detiene. Ignacio propuso la salida: elegir por delegación y dejar cada elección a la vista para cambiarla después.

## Decisiones

1. **Lo que sigue esperando a Ignacio.** Solo esto:
   - el dinero y los términos legales (`service:purchase`, `paid-feature:enable`, `license:accept`);
   - el consentimiento OAuth;
   - la protección de ramas;
   - las cuentas a nombre de MACA (D-023);
   - lo que se entrega o firma a su nombre.

   Las reglas propias del agente también lo exigen. Aun así no detienen el trabajo: van a la lista «Te espera a ti» con una opción por defecto y se sigue con otra cosa.
2. **Todo lo demás se decide y se registra.**
   - En diseño, la galería (11).
   - En código, el PR, que se fusiona con la CI en verde y la revisión adversarial sin Blockers ni Majors.
   - En proceso, la bitácora y D-051.
   - Revertir es un PR o una frase en la galería.
3. **La elección por delegación lleva número de galería.**
   - El gate exige `P-NN` en la fila «Elegido por delegación», y que ese número exista como fila de `11-galeria.md`. Así ninguna elección delegada queda fuera de la vista de Ignacio.
   - Toda elección entra en la galería, también las de Ignacio; el gate lo exige solo en las delegadas, porque «Elegido por Ignacio» ya es trazable a él.
   - La palabra «pendiente» sigue fallando.
4. **Gana la mejor variante.**
   - Las diez reglas son el punto de partida.
   - Una variante que rompe una de las diez reglas o un patrón se puede elegir si la investigación y las críticas externas la sostienen. La galería y la evidencia dicen qué regla rompe y por qué.
   - Los mínimos de accesibilidad (margen, objetivo táctil, contraste y texto al 200 %) no se rompen.
   - Si vale para toda la app, la regla se reescribe (`[Global]`).
   - El gate no comprueba reglas, así que no hay que tocarlo para esto.
5. **`TOOLS_POLICY.md` no se edita.** Es un archivo del constructor y el sync lo protege. La regla de quién decide un servicio queda en D-051.
6. **Las elecciones pasadas de Ignacio se conservan.** Por ejemplo, los requisitos «Ignacio chose…» de `product-experience`. Ahora se pueden cambiar por la misma vía, pero no se borran.

## Degradaciones

Ninguna. Se quita una espera humana, no una verificación: la CI, la revisión adversarial y las reglas `deny` siguen igual.
