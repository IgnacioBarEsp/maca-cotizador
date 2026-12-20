# E-603 · Ajustes abre Compras

20 de diciembre de 2026 · [#603](https://github.com/IgnacioBarEsp/maca-cotizador/issues/603) · [Flujos F-25 y F-20](../ux/10-flujos.md) · [Variante P-117](../ux/11-galeria.md)

| Revisión visual | Comprobación |
| --- | --- |
| Elegido por Ignacio | P-117. Se conserva «Ajustes del taller» del HTML v1.17 y el botón abre Compras. |
| Huecos | La acción vive en el bloque Compras de Ajustes. Volver está en la cabecera de la pantalla que abrió. |
| Alcance | El control abre una pantalla de trabajo existente. Usa el enlace subrayado de v1.17. |
| Símbolo | Los controles mantienen sus etiquetas y la flecha conserva su significado de regreso. |
| Familia | Se conserva la misma letra, el marco y los controles de las dos pantallas aprobadas. |

## Línea base y reversión

En `4feda34d`, la prueba ampliada sobre la exportación anterior falla al esperar la pantalla Compras en Edge. El mismo botón abre Flores e insumos. La reversión de la publicación puede regresar a esa versión compatible. Se preservan datos y permisos. Si la regresión afecta el regreso o se pierde el foco, se revierte el PR y se comprueba el recorrido de Más.

## Evidencia

- Parte funcional preliminar. Pruebas de integración y flujos, 27 de 27. TypeScript sin errores. Ruta y retorno en Edge de PC y WebKit móvil. Datos sintéticos. El foco se revisa en la ronda final.
- Capturas privadas `603-before-webkit`, `603-review-webkit` y `603-review-edge`. La revisión independiente observó el retorno de WebKit visualmente idéntico. La exportación no usa cuentas de MACA.
- Avisos registrados. WebKit ignora `interactive-widget`. Metro ignora `NO_COLOR` cuando `FORCE_COLOR` está activo. La exportación y los recorridos terminaron correctamente.
- Constructor. `project-os:check` correcto, 45 pruebas de controles de residencia y archivo, doctor JSON PASS y dos comprobaciones de sincronía estables.


## Ronda final

- PASS. 28 pruebas de integración y flujos y TypeScript sin errores. La web exporta. Edge de PC y WebKit móvil pasan ruta, regreso con Enter y foco en el botón de Ajustes. Las pruebas cubren lectura de colaboradora, ambos orígenes y cambio de sesión. El expediente de diseño se limita al tramo cambiado.
- Revisión independiente de código y diseño. Cero Blockers y Majors abiertos. La falta de foco de retorno era Major y quedó corregida. En Edge el contorno se ve en la acción. WebKit verifica reflujo a 360 × 800 y al 200 % y afirma foco en el DOM. La captura móvil ampliada no se usa como prueba del contorno por el momento en que el guion aplica zoom.
- Estado vacío de Compras visible en Edge. Las ramas de carga, error y conectividad siguen en el componente existente. Observaciones menores: la espera del guion comprueba inactividad de escritura, no fin de carga. La shell puede mejorar el foco al entrar en pantallas como trabajo común. Las series definitivas son `603-after-edge` y `603-after-webkit`.
- Prueba de laboratorio con servicio simulado. La publicación y comprobación del artefacto servido se registran en el PR. Falta verificación autenticada con cuenta y un iPhone físico del taller.
