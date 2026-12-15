# E-080 — Sistema base del lote 2, P-45

Issue: [#400](https://github.com/IgnacioBarEsp/maca-cotizador/issues/400). PR: [#401](https://github.com/IgnacioBarEsp/maca-cotizador/pull/401).
Change: `add-base-design-system` (tareas y readiness en su carpeta de OpenSpec). Galería: P-45 en
[11-galeria.md](../ux/11-galeria.md). Capturas: [vitrina capturada](../ux/propuestas/lote2/capturas.md).

## Qué se entrega

Los componentes del sistema base en `product/app/src/ui/system/`: tokens de Día y Noche, botón con bloqueo del segundo
toque y de la tecla mantenida, hoja y confirmación, campo, búsqueda, aviso con «Deshacer», vacíos, esqueletos, píldoras,
fila de agenda, indicador de guardado, barra de navegación y demás. Ninguna pantalla los usa todavía; la vitrina solo
entra con la puerta de desarrollo y QA y no llega a la exportación de producción.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-45, la especificación de Fable (veredicto y R2), con sus correcciones y las decisiones de la agenda y de «Sin conexión». |
| Huecos y acciones lejos | No. Las acciones van en el pie de la hoja o sobre el dato; con poco alto el pie se desplaza con el contenido y nunca queda fuera. |
| Patrón fuera de su alcance | No. La hoja es para tareas cortas; la confirmación tiene exactamente dos salidas y deshacer queda en el aviso de 5 s. |
| Un símbolo, dos significados | No. La palomita solo dice «Guardado»; la nube tachada solo, sin conexión; «›» solo navega. |
| Familia | La de la especificación de Fable: serif en títulos, sans en el resto, píldoras pizarra para estado y texto con color para dinero. |

## Evidencia

- Pruebas: Vitest de la app 1537/1537, con `src/ui/system` 217; doce alteraciones de F, G, H e I fallan en unitarias.
- Edge a 360 × 800, Día y Noche, 100 % y 200 %: 95 tomas, 0 problemas; texto ×2 medido; agenda de 100 a 200 % en pasos
  de 10; teclado (Enter mantenido, Tab dentro de la hoja) y movimiento reducido medidos.
- Revisiones: Fable (veredicto y R2), Astra (R1 y R2), Reemplazo Astra (R3) y QA PR (R4): 0 Blocker y 0 Major abiertos.

## Límites conocidos

- X (Minor): parte del cableado en React de hoja, confirmación y botón solo lo cubre Edge. Lote 3.
- V (Minor): la modalidad va detrás del nombre en dos renglones y delante en el tercero. Lote 3.
- El importe héroe conserva un tope de 1.3× al 200 %: sin tope mediría 326 px de los 320 disponibles.
