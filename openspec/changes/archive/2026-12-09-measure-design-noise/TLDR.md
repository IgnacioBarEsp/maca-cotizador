# La vara medida

Implementa #214 (`measure-design-noise`). El detalle del pedido pasó el contrato y la prueba en frío aunque es ruido. Desde ahora el arnés mide el ruido:
- `npm run design:noise` cuenta estilos de letra, líneas, acciones, textos y títulos en 360 × 800;
- los compara con las 6 pantallas de la vara (umbral 5, 4, 11, 21 y 1);
- pasar el umbral en 2 medidas o más es FALLA: se corrige o lo acepta Ignacio.

El protocolo 08 lo pide en los pasos 1, 2 y 5, y el gate de archivo exige la fila «Vara» a los changes `ui` nuevos. La lección quedó en los aprendizajes. La evidencia está en [E-043](../../../../docs/residencia/evidence/E-043-measure-design-noise.md).
