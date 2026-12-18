# Fechas y promociones del taller · #547

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/547) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Pedido](E-545-ramos-detalles-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-112. Fechas y promociones de v1.17 en Más. |
| Huecos | Resumen anual plegable, seguido de tres paneles de edición directa. |
| Alcance | El formulario de una fecha anual se abre en una hoja. La promoción requiere un toque expreso en Cotizar. |
| Símbolo | Retirar mediante cruz con nombre accesible y recuperar con Deshacer. |
| Familia | Replicar paneles, botones, interruptores y tipografía del HTML. |

F-14. Referencias del HTML `specialDates`, `dateSchedule`, `dateForm`, `annualAlerts`, `addDates` y `promos`. Desde Más, abrir Fechas y promociones, elegir día y añadirlo requiere tres acciones. Una promoción requiere nombre, dos fechas, porcentaje y confirmación tras abrir la pantalla. Quitar admite Deshacer.

## Resultado

- Fechas especiales se activa, programa y recupera; los avisos anuales usan el calendario local.
- Un día sin envío avisa al apartar a domicilio y deja disponible la recolección.
- Se rechazan periodos inválidos y porcentajes fuera de intervalo. Solo las promociones vigentes se ofrecen al cotizar, y aplicarlas requiere un toque de la florista.
- Quitar un día, una fecha fuerte o una promoción se deshace en la misma sesión.
- Al recargar se recuperan los ajustes sin alterar pedidos, turnos ni zonas. El Worker exige `baseRevision` para `dates117`, rechaza contenido inválido y escrituras obsoletas y conserva `noDeliveryDates`.

## Control

Paridad visual contrastada con el HTML v1.17 a 1366 × 850. La primera versión usaba tarjetas, «Volver» al lado del título y botones anchos. Se corrigió a columna de 760 px, «Volver» con flecha sobre el título, secciones sin tarjeta con separador, enlaces subrayados para añadir y campos de 52 px. El contrato de flujos registra Dates117 como pantalla. El resumen anual es una pieza de esa pantalla.

Aplicación 2408, dominio 600, Worker 29 en `delivery.test.ts`, con tipos correctos en los tres paquetes. Paquete web 547-web-4, datos sintéticos, almacenamiento real y transporte de ensayo. Edge 1366 × 850, WebKit 390 × 844 y texto al 200 % a 360 × 800 en PASS. Capturas locales en 547-shots-edge5, 547-shots-webkit5 y 547-shots-zoom5. Una corrida anterior de WebKit agotó la espera del saldo en cero después de cobrar. Pasó al repetirla con el mismo paquete y también con el paquete nuevo. WebKit ignoró interactive-widget. El ancho de columna de 800 px con padding se ajustó después de las capturas: es un solo valor CSS, comprobado con tipos y pruebas. Prueba física y auditoría extensa aplazadas. Producción pendiente.

## Recuperación

Si aparece un descuento inesperado o un día equivocado, desactivar la edición web y la oferta de promociones nuevas, conservar los ajustes guardados y recargar la última revisión del taller. Ver [límites](../descartadas.md).
