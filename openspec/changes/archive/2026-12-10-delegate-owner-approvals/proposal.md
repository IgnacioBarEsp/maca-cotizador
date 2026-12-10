Originating issue: [#227](https://github.com/IgnacioBarEsp/maca-cotizador/issues/227).

Dependencias: #216, #218 y #219, fusionados.

## Why

Ignacio deja la PC de 4 a 5 días antes de la entrega del 18 de diciembre. Varias reglas detenían el trabajo hasta que él aprobara:
- 08 decía «Ignacio elige» antes de programar;
- el gate de archivo pedía «Elegido por Ignacio»;
- los permisos pedían su sí para el push, la fusión, la escritura en GitHub y el release.

Ignacio, el 9 de diciembre: «quitalas, mas bien sustituye por cosas para que revise o cambien en cualquier momento como la solucion que encontramos de la galeria de variantes». Y después: «siempre escoger la mejor variante, no la variante que más te restrinja».

## What Changes

- **`docs/residencia/ux/11-galeria.md`, nueva:** cada pantalla con su número fijo (P-NN), sus variantes, la elegida, quién y por qué, y su estado. Ignacio la cambia con una frase.
- **08:**
  - «Gana la mejor variante, no la más obediente»: las reglas son el punto de partida, y la investigación y las críticas externas pesan más que la costumbre;
  - el paso 3 elige por delegación y registra en la galería;
  - los pasos 4 y 6 siguen esa regla;
  - las 6 capturas de ejemplo se pueden criticar y mejorar.
- **El gate de archivo** acepta «Elegido por delegación» con su número de galería. Sus pruebas cubren con galería, sin galería y «pendiente».
- **Arneses:**
  - `.project-os/instructions.md` y `path-rules.json` (`ui-design`) dicen la regla nueva;
  - el hook de diseño, también;
  - los espejos se generan.
- **`.project-os/permissions.json`:**
  - `github:write`, `git:push`, `merge`, `release` y `secret:create-or-rotate` pasan a `allow`;
  - el dinero, las licencias, el OAuth y la protección de ramas siguen en `ask`, pero no detienen el resto.
- **Specs:**
  - `product-experience`: «Visual ground truth» acepta la delegación con galería;
  - `residency-source-of-truth`: nuevo requisito «Delegated decisions stay reviewable».
- **`landing/README.md`:** el pendiente 1 (la autorización de MACA) queda hecho.
- **Registro:** D-051, E-046, la fila de la historia y el mapa de contexto.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: el requisito «Visual ground truth».
- `residency-source-of-truth`: el requisito nuevo «Delegated decisions stay reviewable».

## Impact

- **Afecta:** documentos, reglas de los arneses y `scripts/check-residency-state.mjs`.
- **No afecta:** la app, la landing, los datos y los servicios.
- **Los changes `ui` anteriores** siguen pasando: «Elegido por Ignacio» sigue valiendo.
