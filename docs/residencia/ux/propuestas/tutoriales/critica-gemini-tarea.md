# Tarea para Gemini: crítica externa de P-37, tutoriales cortos por pantalla (#352)

## Prohibido

- **No abras imágenes**, salvo las 7 capturas `ronda1-*.png` de esta carpeta.
- **No abras carpetas privadas**: nada bajo `docs/residencia/private/`, ni otra carpeta llamada `private`.
- No cambies archivos del repositorio. Tu respuesta es texto.

## Contexto (léelo en este orden)

1. `docs/residencia/ux/propuestas/tutoriales/ronda1.md`: dónde sí y dónde no, las variantes A, B y C, y la elección B.
2. `docs/residencia/ux/propuestas/tutoriales/prototipo-tutoriales.html` (`?v=a|b1|b2|b3|bramo|c`) y sus capturas.
3. `docs/residencia/ux/08-protocolo-de-diseno.md`: tokens, las diez reglas y los patrones con su alcance.
4. `product/app/src/shell/firstRun.ts` y el aviso de `product/app/src/ui/HomeScreen.tsx`: la regla de un solo aviso de P-32.

Persona: florista no técnica que abre Precios y descuentos por primera vez. Todos los datos son ficticios.

## Preguntas

1. ¿La tabla «dónde sí y dónde no» deja fuera una pantalla que sí necesita un tutorial, o mete una que no lo necesita?
2. ¿B enseña mejor que A y que C? Si propones otra variante, descríbela en 5 líneas.
3. ¿Los textos de los tres pasos de B son palabras de florista? Propón otro texto si alguno no lo es.
4. Las cuatro preguntas de 08 sobre B, incluido el texto al 200 % (`ronda1-b2-200.png`).
5. ¿Hay riesgos con Animaciones Reducidas, con un lector de pantalla o al usarla sin cuenta?

## Formato de respuesta

Cada hallazgo se clasifica como Blocker, Major, Minor o Question y lleva su arreglo en una línea. Al final da el
veredicto: «B se queda», «B con cambios» o «otra variante». El orquestador lo copia en `critica-gemini.md`, en esta
carpeta.
