## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 400`: PASS 13 · FAIL 0 (14 dic), tras enriquecer #400 y sumarlo al Project.
- [x] 1.2 Regla 0 de 08: no se arregla con un dato; la estructura la fija la especificación de Fable, que manda por decisión de Ignacio. P-45 en `docs/residencia/ux/11-galeria.md`, con las tres variantes que Fable elige (serif, aviso, esqueleto); el veredicto reescrito fijó píldoras, indicador y vacío.

## 2. Sistema base

- [x] 2.1 `tokens.ts`, `variants.ts`, `SystemProvider.tsx` y `motion.ts`: Día y Noche, tipografía con Libre Caslon Text (400/700) y Plus Jakarta Sans (400–700), radios, espacios, alturas y movimiento con «Reducir movimiento».
- [x] 2.2 Componentes con prueba: botón, pie de acción, campo, buscador, hoja, confirmación, aviso de 5 s, vacío, esqueleto, píldoras de estado y dinero, indicador de guardado.
- [x] 2.3 `lucide-react-native` 1.91.0, versión exacta; gorhom y sonner descartados (proposal.md, «Librerías»).
- [x] 2.4 Vitrina: `Vitrina.tsx`, `vitrinaGate.ts` y `App.tsx`. La exportación web sin bandera no contiene la vitrina (0 archivos con su texto) y con `EXPO_PUBLIC_VITRINA=1` sí (1), ambas con `--clear`.
- [x] 2.5 `flows/registry.ts` y `10-flujos.md`: tres acciones declaradas (60 en total).

## 3. Evidencia

- [x] 3.1 Vitest app 1406/1406 (`src/ui/system` 86) y shared 328/328; `tsc --noEmit` de app y shared sin errores.
- [x] 3.2 Edge a 360 × 800 con `scripts/capturar-vitrina.mjs`: 56 tomas (12 secciones × Día y Noche × 100 % y 200 %, 4 de variantes B y 4 con la hoja abierta), 0 palabras partidas o fuera. Antes de corregir, las tomas hallaron 6 roturas: botón que cortaba el importe, pie que partía «$1,040.00», «MXN» fuera del campo, importe héroe, fila de pedido y fila de agenda al 200 %.
- [x] 3.3 `npm run project-os:check`.
- [ ] 3.4 Elección de las tres variantes por Fable sobre `docs/residencia/ux/propuestas/lote2/hoja-de-contactos.png`.
- [ ] 3.5 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño).
