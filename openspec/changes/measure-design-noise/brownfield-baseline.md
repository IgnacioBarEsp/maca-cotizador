# Línea base: la vara medida (#214)

Corte de partida: `c8025a3` (`main`, tras fusionar #211). La DoR de #214 dio 13/13 PASS.

## Estado previo

1. **Protocolo 08 (`docs/residencia/ux/08-protocolo-de-diseno.md`):**
   - el paso 1 pide 12 elementos como máximo, contados a ojo;
   - el paso 2 dice que una pantalla con datos propios «suele pasar sola» la prueba en frío;
   - la tabla del paso 5 no tiene ninguna medida de ruido;
   - la vara se citaba por nombre («las 6 capturas»), sin medir lo que comparten.
2. **Herramientas (`scripts/design/`):** `cold-open.mjs` hace la prueba en frío y la del primer vistazo con un modelo local; `hooks.mjs` recuerda el protocolo y frena el turno sin prueba en frío. Nada mide la composición.
3. **Gate de archivo (`scripts/check-residency-state.mjs`):** un change con superficie `ui` necesita las filas «Prueba en frío» y «Primer vistazo» con PASA, o FALLA «aceptado por Ignacio».
4. **Medida privada (#208):** el arnés de recorridos de la ola 1 mide el ruido de cada paso y lo compara con la vara. Vive en una carpeta privada sin versionar.

## Medidas de partida (360 × 800, ola 1 de #208)

| Pantalla | Estilos | Líneas | Acciones | Textos | Títulos |
|---|---|---|---|---|---|
| Ayuda (vara) | 5 | 0 | 2 | 6 | 1 |
| Preferencias (vara) | 3 | 0 | 5 | 10 | 1 |
| Calcular porcentaje (vara) | 4 | 3 | 3 | 10 | 1 |
| Precios y descuentos (vara) | 5 | 4 | 2 | 21 | 1 |
| Clientes (vara) | 3 | 1 | 3 | 3 | 1 |
| Ficha de la clienta (vara) | 4 | 0 | 11 | 21 | 1 |
| Detalle del pedido (la mala) | 6 | 8 | 8 | 19 | 3 |

Con el umbral de la vara salen ruidosos 57 de 94 pasos.
