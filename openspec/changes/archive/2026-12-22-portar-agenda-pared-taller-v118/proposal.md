# Propuesta: portar la Agenda de pared F7 y la barra de escritorio al taller Web v1.18

## Why

[#656](https://github.com/IgnacioBarEsp/maca-cotizador/issues/656) es el tramo final F7 del [port P-134](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596). El HTML final v1.18, elegido por Ignacio el 21 de diciembre de 2026 (D-064, P-134), manda en la Web del taller: desde 851 px hay una sola barra superior de escritorio, la Agenda de escritorio se vuelve pared semanal en su ancho de canon y los seis estilos de Agenda con su cambio de post-it vienen de #651. La base de trabajo parte de `344f4a5b` (tras #645/PR #652): la barra y el marco aún dependen de #651, la Agenda ancha y los escritores de pedidos/archivo dependen de #648, y Clientes ya entrega lista y ficha lado a lado desde 1100 px. Sin este tramo, la Web v1.18 no tiene la pared semanal de F7 ni puede demostrar que las acciones de pared reutilizan las guardas reales de pedidos sin borrar dinero.

DoR de #656: PASS 13/13 verificado el 21 de diciembre de 2026. La referencia visual privada se leyó en solo lectura y no se enlaza ni versiona.

## What Changes

- **Marco y barra única de escritorio:** reutilizar el shell de #651 para mostrar una sola barra superior desde 851 px, sin riel ni barra inferior duplicados; conservar la composición móvil por debajo de 851 px y la lista y ficha de Clientes lado a lado desde 1100 px que #645 ya entrega. Verificar foco, selección y navegación al cruzar 850/851, 1099/1100, 1179/1180 y al 200 % de texto o zoom.
- **Agenda de pared semanal v1.18:** desde 1180 px y sin búsqueda ni filtro activos, mostrar la pared de siete columnas de día consecutivas desde hoy o desde el ancla elegida, con columna `Atrasados` cuando el ancla es hoy, resumen de estados y `Por cobrar` por día, post-its/cards con cliente, ramo, entrega, hora, estado, avance y saldo, leyenda de estados y controles visibles para semana anterior, semana siguiente, `Volver a hoy`, buscar, filtrar, fecha y ayuda `?`. Entre 851 y 1179 px, con búsqueda o filtro, o en teléfono, se conserva la lista v1.18 de #648; en teléfono se deriva el estilo de #651.
- **Seis estilos y cambio de post-it:** consumir la única fuente de preferencias de #651 (`workshopStyle118` sobre `PREFERENCES_KEY`/`prefs117`) con exactamente Corcho, Pizarra, Kraft, Libreta, Casillas y Foto, Corcho por omisión, y la preferencia de cambio `Se arranca`, `Se colorea` u `Otro encima`. En Pizarra el cambio se borra y reescribe con gis; en los demás estilos se aplica la mecánica que corresponda al canon. Movimiento reducido por sistema o preferencia conserva señales estáticas, foco, Deshacer y confirmación, sin transformaciones ni animaciones de post-it. No se crea un segundo almacén, clave ni selector paralelo.
- **Acciones reales y reversibles:** abrir un pedido; cambiar su entrega con drag o menú visible usando el mismo escritor de `Editar entrega`/`Guardar entrega`, con guarda de fecha/reglas/estado/revisión/permiso/sesión y `Deshacer`; cambiar de semana sin escribir datos y sin retroceder antes de hoy; avanzar con el siguiente paso real de pedidos, abriendo cobro o entrega cuando correspondan en vez de cobrar o entregar solos; el cesto sobre un pedido activo abre el flujo existente de Cancelar (nunca manda a Papelera) y la caja sobre un entregado usa el archivo reversible de #648. Ninguna acción borra ni edita un movimiento de dinero; cancelar con reembolso usa la reversa atómica append-only existente y con crédito no toca pagos.
- **Teclado, menú visible y coordinación de gestos:** todo gesto de pared es un atajo; las mismas acciones existen en controles o menú visibles, alcanzables con teclado, con foco visible, retorno al control de origen, anuncios accesibles y objetivos de 48 px. Los gestos propios de la pared (arrastrar post-it, soltar en cesto/caja, desplazar la pared en un hueco, cambiar de semana al borde) siguen el contrato y los umbrales que coordine #657; #656 no crea un motor global ni implementa los recorridos o gestos de teléfono de #657.
- **Evidencia y documentación en apply:** pruebas automáticas de proyección, guardas, escritores, conflictos, dinero append-only, accesibilidad y flujos; recorridos Edge con datos ficticios a 360, 390, 850, 851, 1024, 1099, 1100, 1179, 1180 y 1280 px, Día/Noche, 200 %, teclado y movimiento reducido; actualización de `10-flujos.md`, `flows/registry.ts` y evidencia local sin versionar capturas privadas.

## Capabilities

### Modified Capabilities

- `product-experience`: barra única de escritorio, pared semanal v1.18, estilos de Agenda/post-it, movimiento reducido, menú visible, equivalencia de teclado y mínimos de 08.
- `product-orders`: acciones de la pared sobre los escritores y guardas existentes de pedidos, cambio de entrega con Deshacer, avance, cancelación desde cesto y archivo reversible desde caja, sin borrar movimientos de dinero.

## Dependencias y estado verificado

| Issue | Estado verificado (21 dic 2026) | Dueño y contrato | Uso en #656 |
|---|---|---|---|
| [#643](https://github.com/IgnacioBarEsp/maca-cotizador/issues/643) | CLOSED; Proyecto «Completado» | Base web v1.18: tokens, capa lista y servicio de efectos. | Tokens Día/Noche, duraciones, radios y movimiento reducido. |
| [#645](https://github.com/IgnacioBarEsp/maca-cotizador/issues/645) | CLOSED; Proyecto «Completado»; PR #652 integrado en la base | Clientes v1.18, ficha y Club; lista+ficha lado a lado desde 1100 px. | Reutilizar su composición a 1100 px y probarla como regresión; no se modifica. |
| [#647](https://github.com/IgnacioBarEsp/maca-cotizador/issues/647) | CLOSED; Proyecto «Completado»; PR #658 integrado en `origin/main` | Cotizar/Mis cotizaciones, `quoteMarks118` y descarte #635. | Antecedente del contrato lateral tolerado que #648 extiende a pedidos; no se toca. |
| [#648](https://github.com/IgnacioBarEsp/maca-cotizador/issues/648) | **OPEN; Proyecto «En progreso»**; sin integración en la base de esta propuesta | Fase 3B: Apartar, Agenda v1.18, comanda, Mis pedidos, Papelera única y `orderMarks118`/archivo/cancelación/reapertura. | Dependencia dura: #656 consume su lista ancha, proyección de pedidos, escritores/guardas de entrega, avance, cancelación y archivo; no replica dominio, almacén ni pantalla. La implementación espera su contrato integrado. |
| [#651](https://github.com/IgnacioBarEsp/maca-cotizador/issues/651) | **OPEN; Proyecto «En progreso»**; sin integración en la base de esta propuesta | Fase 5: marco/cabecera/dock, Más/Ajustes, seis estilos de Agenda y cambio de post-it en la fuente única de preferencias. | Dependencia dura: #656 consume su marco/barra, `workshopStyle118`/`prefs117`, atributos de estilo y movimiento reducido; no crea otro marco ni preferencia. La implementación espera su contrato integrado. |
| [#657](https://github.com/IgnacioBarEsp/maca-cotizador/issues/657) | OPEN; sin estado en el Proyecto | Gestos y recorridos J1–J3 del taller. | Coordinación de contrato de gestos (umbrales, cancelación, prioridad a scroll, equivalente visible); no bloquea la propuesta ni la operación por menú/teclado. |

Ninguna dependencia abierta se declara entregada. #656 no modifica archivos de #648, #651, #645 ni #657 y no hace commits, push, PR ni cambios remotos en esta fase.

## Superficies y alcance

- **documentation:** completo. TLDR, línea base, diseño, tareas, deltas, readiness y revisión de residencia.
- **ui:** completo. Marco/barra de escritorio en la integración de #651, pared de Agenda v1.18, estilos de #651 aplicados a la pared, interacciones, teclado, movimiento reducido y pruebas/evidencia de interfaz.
- **backend-api:** se declara porque las acciones reales atraviesan los contratos y guardas de pedidos/Worker existentes (#648). No se añaden rutas, entidades, campos, respuestas HTTP ni migraciones; la evidencia cubre contrato, errores, compatibilidad y humo con los escritores existentes.
- **Sin `data-migration-sync`:** no hay esquema, migración, sincronización ni retención nuevos de #656; `orderMarks118` y las preferencias locales pertenecen a #648 y #651 respectivamente.

## Impacto

En apply se esperan cambios acotados en `product/app/src/ui` (componentes/estilos de la pared y su integración con el marco/Agenda existentes), `product/app/src/order` solo para proyecciones puras de pared si hicieran falta, pruebas y fixtures web con datos ficticios, y documentación de flujos/evidencia. No se modifican `product/server`, `product/shared` ni el esquema de datos. Sin dependencias, librerías ni licencias nuevas. En esta propuesta no se escribe `product/`.

## Riesgos y rollback

- **Dependencias abiertas (#648/#651):** contrato no congelado o divergente. Mitigación: esperar integración o contrato congelado, consumir sus APIs/atributos sin duplicar almacenes/escritores y probar convivencia antes de cerrar.
- **Escritura falsa desde arrastre:** soltar sin guarda, revisión obsoleta, permiso/sesión cambiados o cancelación de puntero. Mitigación: usar `applyOrder117`/`editDelivery` con revisión exacta, comprobar reglas y ACK, cancelar con Escape/`pointercancel` sin escribir y no ofrecer estado optimista como guardado.
- **Pérdida o borrado de dinero:** un atajo de pared que mutile pagos o confunda Cancelar con Papelera. Mitigación: no exponer borrado/edición de pagos, reutilizar `payments`/`paymentReview`/cancelación de #648, probar centinelas de pagos tras mover entrega, deshacer, avanzar, abrir Cancelar y archivar.
- **Desborde, foco o barra duplicada:** anchos 850/851, 1100, 1179/1180 y 200 %. Mitigación: una sola pieza de marco, pruebas de ausencia de doble navegación, reflujo 0 px, foco/selección conservados al redimensionar y cambiar de semana.
- **Preferencias duplicadas o animación no deseada:** Mitigación: consumir solo `workshopStyle118`/`prefs117` de #651; con movimiento reducido no hay transformaciones ni animaciones y permanecen señales estáticas, Deshacer y confirmación.

**Rollback:** revertir la capa de pared y su integración de marco al estado integrado de #648/#651; la Agenda vuelve a la lista ancha y el marco a la barra/preferencias vigentes. Conservar pedidos, pagos, folios, historial, entregas y preferencias compatibles; no hay migración ni limpieza que deshacer. Si una dependencia se revierte, la pared se apaga y cae a la lista de #648 sin tocar datos.

## Non-goals

- Implementar el motor global de gestos, los gestos de teléfono ni los recorridos J1–J3 de #657.
- Reimplementar la Agenda/lista, comanda, apartado, Mis pedidos, Papelera, marcas de pedidos o escritores de #648.
- Reimplementar marco, Ajustes, preferencias, seis estilos o cambio de post-it de #651; crear una segunda clave/almacén de preferencias.
- Borrar, editar o purgar movimientos de dinero, pagos, folios o historial; crear una Papelera paralela, vaciar, archivar automáticamente o cambiar retención.
- Cambiar Clientes/Club de #645, Cotizar de #647, backend, esquema, sincronización, APK, producción o publicar capturas/fuentes privadas.
- Abrir variantes nuevas de diseño: P-134/HTML final v1.18 ya fue elegido por Ignacio.
