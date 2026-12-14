# P-32 · Bienvenida, entrar y recorrido del primer uso · ronda 1

Issue [#137](https://github.com/IgnacioBarEsp/maca-cotizador/issues/137), 14 de diciembre de 2026. Flujo [F-13](../../10-flujos.md). Prototipo: [`prototipo-onboarding.html`](prototipo-onboarding.html) (`?v=A&s=1` una pantalla, `?v=A` la tira, `&anim=reducidas|normales|especiales`). Tokens y letras de `product/app/src/ui/theme.ts`, moño de `OrderKit.tsx`, logo real. Datos ficticios (Rosa, Elena R., Sofía M., Paula G.).

## Paso 0

- **¿Se arregla con un dato o un nombre?** No. Hoy, sin sesión, la app abre en Cotizar con el catálogo vacío: falta una puerta y una forma de entrar con la cuenta antes del vacío.
- **Modelo mental (3 líneas).** Mayra y Stephanie cotizan por WhatsApp con su Excel y su libreta ([03-journeys](../../03-journeys.md)). Aprenden haciendo un pedido real, no leyendo. La primera vez quieren ver su catálogo del taller, no una app vacía (QA de Ignacio sin sesión, P-31; #137).

## Variantes

| | A · Portada y recorrido sobre las pestañas reales | B · Cuatro láminas antes de entrar | C · Entrar de una vez y primeros pasos en Cotizar |
|---|---|---|---|
| Capturas 360 × 800 | [A1](ronda1-a1.png) · [A2](ronda1-a2.png) · [A3](ronda1-a3.png) · [A4](ronda1-a4.png) | [B1](ronda1-b1.png) · [B2](ronda1-b2.png) · [B3](ronda1-b3.png) · [B4](ronda1-b4.png) | [C1](ronda1-c1.png) · [C2](ronda1-c2.png) · [C3](ronda1-c3.png) · [C4](ronda1-c4.png) |
| Tira 1280 × 800 | [A](ronda1-a-1280.png) | [B](ronda1-b-1280.png) | [C](ronda1-c-1280.png) |
| Estructura | Portada con el logo, «Entrar con mi cuenta» (contorno) y «Probar sin cuenta» (texto); el formulario se abre en su lugar. Después, un globo anclado a cada pestaña real (1 de 4 … 4 de 4); el último termina en «Cotizar mi primer ramo». | Cuatro láminas a pantalla completa con un dibujo dorado y una línea; la cuenta llega al final; aterriza en Cotizar con un aviso. | La portada ya trae correo y contraseña; Cotizar muestra «Primeros pasos · 0 de 4», cuatro filas que abren la tarea real y se marcan «Hecho». |
| Toques usual · largo | **8 · 9** | 8 · 9 (5 con «Saltar») | 4 hasta la primera acción · 10 para los cuatro pasos |

Usual: con cuenta, recorrido completo y la primera acción real. Largo: «Probar sin cuenta», recorrido completo, y más tarde entrar desde el vacío del Catálogo (P-31).

## Cuatro preguntas

**A.**
1. Huecos y distancia: la portada deja aire bajo «Probar sin cuenta», propio de una puerta y no de una pantalla de trabajo; cada globo vive junto a su pestaña, y la acción real, dentro del último globo.
2. Patrones: el globo anclado está en su alcance (leer algo breve, anclado a su control). El moño bajo el título no está en la lista de su patrón: [Local] se extiende a la Bienvenida, que es la firma de la casa en la puerta, como en Ayuda. El botón de contorno es la única acción de la portada.
3. Símbolos: «1 de 4» es texto, sin puntos ni aros (esos son de la cinta). La raya de tinta de la pestaña sigue diciendo «estás aquí».
4. Familia: la banda del logo es la de «Hola de nuevo» (`Root.tsx`); las pestañas detrás son las reales. Sí.
- **Animaciones.** Especiales: el moño se traza en 600 ms y un brillo cruza la banda; al terminar, barrido en la barra y chispa del moño (#127). Normales: solo el trazo y el globo que se desliza entre pestañas (`motion.enter`). **Reducidas:** el moño aparece completo, sin barrido ni chispa; el globo cambia de pestaña con un fundido de 150 ms (`noticeReducedEnter`), sin desplazarse.

**B.**
1. Huecos: el botón queda abajo, lejos del dato, tras un hueco (rompe la regla 4). Las láminas explican sin datos (regla 8).
2. Patrones: la lámina con dibujo grande no existe en la casa; el dorado adorna (regla 5).
3. Símbolos: el moño grande dice «listo» y en Ajustes dice «la casa»: dos significados (regla 6).
4. Familia: se parece a cualquier app y no a Clientes. Y la industria (Apple HIG, Material) desaconseja los carruseles previos: se saltan y no enseñan.
- **Reducidas:** los dibujos aparecen completos y las láminas cambian sin deslizarse.

**C.**
1. Huecos: ninguno, y la acción está junto a su fila. Pero la puerta sin «Bienvenida» con alma: la portada es un formulario.
2. Patrones: la lista «Primeros pasos» empuja Cotizar hacia abajo: dos tareas en una pantalla (regla 1). «Hecho» en dorado está en su alcance.
3. Símbolos: «›» sigue siendo «lleva a otro lugar». Bien.
4. Familia: sí, como Ayuda (C4). Pero no enseña Pedidos ni Clientes hasta que los usa.
- **Reducidas:** «Hecho» aparece sin barrido; la lista se pliega sin animación.

## Elección por delegación: A

Claude, 14 de diciembre, sin subagentes. A enseña sobre las pantallas reales y no antes de ellas, pone cada explicación junto a su control (globo anclado en su alcance) y termina en una acción real. Cuesta lo mismo que B y tiene «Saltar» en cada globo. B rompe las reglas 4, 5, 6 y 8 y es el patrón que la industria desaconseja. C llega antes a la primera acción, pero deja a Cotizar con dos tareas y pierde la bienvenida con alma. De C se toma una pieza para A: la fila «Ver la bienvenida otra vez» en Ajustes › Ayuda (C4).

**Para la crítica externa (Gemini, Codex o kimi), solo con las capturas de esta carpeta:**
- ¿El globo de 4 paradas sobre las pestañas reales se entiende sin leer, en un teléfono de 360 px?
- ¿«Probar sin cuenta» como acción de texto pesa lo justo frente a «Entrar con mi cuenta»?
- ¿Sobra el aire bajo los botones de la portada (A1)?
- ¿La acción final debe ser «Cotizar mi primer ramo» o tocar un ramo del Catálogo?

Pendiente para ronda 2: Oscuro (#127) cuando sus tokens entren en `theme.ts`; texto al 200 %; el globo cuando el teclado o el texto grande lo empujen.
