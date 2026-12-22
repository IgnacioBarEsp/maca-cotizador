# Propuesta: portar Cotizar y Mis cotizaciones al taller Web v1.18

## Why

[#647](https://github.com/IgnacioBarEsp/maca-cotizador/issues/647) es la fase 3A del port v1.18 de [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596). El HTML final v1.18, elegido por Ignacio en P-134 y registrado por D-064, es la referencia visual y de comportamiento de la Web para Cotizar y Mis cotizaciones. La base `c8eb86f9` conserva Cotizar v1.17 montado en `QuoteDesk117`/`QuoteWorkspace117`/`ConnectedQuote117`, la tarjeta v1.17 en `ReviewQuote117`, el historial con filtros anteriores y la capa v1.18 de #643 inactiva. Sin este change, la Web no ofrece Inicio Cotizar, catálogo/Por monto, editor en tablitas ni los filtros v1.18, y una migración ingenua podría perder borradores, opciones, recetas o estados anteriores.

## What Changes

- **Inicio Cotizar (P-134):** `¿Cómo quieres cotizar hoy?`, modos `Desde cero` (`Ramo a medida`), `Desde un ramo` (`Elige uno del catálogo`) y `Por monto` (`Según el presupuesto`), `Mis cotizaciones` con filas recientes y `Ver todas`, y `Para cotizar rápido` en escritorio; fondos sobrios de papel marfil/cordel y kraft, sin píldoras.
- **F1 · Desde cero:** iniciar en `Desde cero`, editar la receta en hoja blanca con búsqueda de flores e insumos, cantidades, presentaciones, costo faltante y deshacer; dos opciones con pestañas y retiro reversible; tamaño con receta propia; foto de referencia tocable; ver la tarjeta en vivo; guardar, recargar, reintentar o entrar a `Apartar pedido` conservando la opción, receta, tamaño y foto elegidos.
- **F2 · Desde un ramo:** catálogo en arcos con foto instantánea y cinta; búsqueda por ramo o flor; hoja de filtros con orden y flores múltiples; `Todos`, `Favoritos`, `Más vendidos`; precio o `Revisar precio`, corazón de favorito, estado vacío con salida; tamaños ocultos fuera de tarjetas, conteos, filtros y ofertas; abrir el editor con la opción elegida.
- **F3 · Por monto:** monto escrito, rangos, `Otro monto` y orden por precio; ofertas que caben con su precio y ganancia; `No alcanzan` plegado; `Armar uno desde cero con $X`; el mismo editor y tarjeta que F1/F2.
- **Editor en tablitas y tarjeta:** receta en hoja blanca, ganancia en hoja verde, tarjeta kraft tocable que abre su propia hoja y cuarto recibo/ticket con precio y acciones; receta con costo faltante y deshacer; margen elegido como etiqueta colgante que **muestra el precio que da cada margen** (confirmado en el código final v1.18); `Precios de temporada`; descuento explícito en hoja verde; foto privada por opción; total único tras descuento; guardado y recuperación ante cierre, recarga y reintento; `Guardar y salir` y entrada a `Apartar pedido` conservadas con la opción elegida.
- **Tarjeta y compartir:** tarjeta en vivo con la opción elegida; compartir usa solo datos públicos (sin costos, márgenes, referencias internas, notas privadas ni foto privada no autorizada); un fallo conserva el borrador y reintentar no duplica escrituras; contratos de compartir existentes respetados.
- **F5 · Historial (Mis cotizaciones):** filtros exactos `Todas`, `Esperan respuesta`, `Sin compartir`, `Vencidas`, `Apartadas`, `Archivadas`, en ese orden y sin séptimo filtro; búsqueda por ramo/clienta/folio sin distinguir mayúsculas ni acentos; filas en hoja cuadriculada con sello de estado; agrupación `Esta semana`/`Antes`; abrir, archivar, sacar del archivo y **mover a la papelera** mediante una acción visible y accesible en la fila (además del gesto); recuperación en la **única Papelera de Más** que pertenece a F10 (#648), sin crear un destino ni filtro paralelos; estados anteriores (`borrador`, `enviada`, `aceptada`, `rechazada`, `cancelada` y `answer117`) legibles y sin reclasificación destructiva.
- **Persistencia compartida y compatible (corrige Major 1 y Major 2):**
  - No se añaden campos a `quote`: su diccionario v1.17 rechaza campos desconocidos y `recordToQuote`/`readQuote` descarta la fila completa al leerla. Tampoco se edita `status` para simular archivo o Papelera.
  - Las marcas reversibles de archivo y Papelera viven en una **entidad lateral sincronizada `quoteMarks118`** (una fila por cotización, `id = quoteId`), con `archivedAt118` y `binnedAt117` opcionales; la cotización canónica queda intacta y v1.17 sigue validándola y editándola sin pérdida. La app v1.18 **proyecta** las marcas sobre la cotización al leer; los clientes v1.17 ignoran la entidad lateral (precedente tolerado de #566) y ven las cotizaciones como antes (degradación segura sin pérdida).
  - Se evaluó y descartó `setting` (límites de 16 KiB/32 KiB, ACL `catalogo` frente a `quote` sin permiso, concurrencia sobre `setting/global`, y rechazo estructural de v1.17 a filas `setting` no globales o campos nuevos), los campos directos en `quote` con proyección por protocolo (mayor superficie y rollback frágil) y una migración normal de reescritura (innecesaria y contraria a preservar registros); el tradeoff completo está en `design.md`.
  - Un mismo contrato de marcas y proyección compone el `discard117` existente de #635 (sin moverlo ni duplicarlo) con archivo/Papelera y con la Papelera de F10 (#648). La recuperación de Papelera conserva la regla de la casa: administradora o Deshacer del mismo dispositivo dentro de 15 minutos; no hay purga, vaciado, borrado físico ni cambio de retención.
  - Rollout: primero el Worker/diccionario compatibles que toleran y validan la entidad lateral y mantienen la escritura nueva tras un interruptor; se prueban ambos clientes; después se enciende la UI v1.18. Rollback: apagar el escritor y revertir la UI; las cotizaciones nunca cambiaron de forma, la entidad lateral queda inerte y los clientes v1.17 siguen leyendo y editando todo. El rollback completo de Worker conserva las filas laterales en `records` sin pérdida ni purga.

## Capabilities

### Modified Capabilities

- `product-experience`: se añade el requisito observable de Cotizar y Mis cotizaciones Web v1.18 (P-134), con mínimos del protocolo 08, papel/tablitas, temas, foco, 200 %, movimiento reducido y revisión visual.
- `product-quoting`: se añaden requisitos observables para F1 Desde cero, F2 Desde un ramo, F3 Por monto, editor/tarjeta, compartir privado, F5 Mis cotizaciones con seis filtros exactos, archivo y acción de mover a la única Papelera de Más, y compatibilidad de estados previos.
- `product-data-model`: nuevo contrato de persistencia compatible de marcas reversibles de cotización en la entidad lateral `quoteMarks118`, proyección sobre `quote` sin reescribirlo ni cambiar `status`, y contrato compartido con #635 y F10.

## Superficies y alcance

- **documentation:** completo. TLDR, línea base, propuesta, diseño, tareas, deltas, readiness, residencia, flujos y evidencia de diseño.
- **ui:** completo. Pantallas y componentes Web v1.18 de Cotizar y Mis cotizaciones; reutiliza el montado actual y CSS web acotado, sin iframe, panel ni envoltura DOM. La Papelera visible es la única de Más (F10, #648); aquí solo se añade la acción `Mover a la papelera` y su contrato/aviso/Deshacer en Mis cotizaciones.
- **backend-api:** compatibilidad y contrato de sincronización existente. No hay rutas, endpoints, respuestas HTTP nuevas ni protocolo nuevo; se añade la entidad `quoteMarks118` al diccionario/`sync`/permisos/validación y se mantiene el contrato de compartir. Evidencia: contrato, errores, compatibilidad y humo de sincronización existente.
- **data-migration-sync:** persistencia aditiva sin migración de datos ni reescritura. La entidad lateral se guarda en la tabla genérica `records` (sin DDL nuevo), se incluye en respaldos, no contiene datos personales y se ignora de forma tolerante por v1.17; no hay purga ni cambio de retención. Evidencia: integridad, concurrencia/reintento, lectura de ambas versiones, respaldo/restauración y rollback.

**Dependencias, coordinación y aislamiento:** #643 cerrada; #645 (Clientes, ficha y Club) trabaja en paralelo y no se toca. #648 (Fase 3B, F10) consume el contrato de `quoteMarks118` y de la Papelera única en Más; #647 no crea otra Papelera ni otro destino/filtro. Se conserva la entrada a `Apartar` y su contrato/opción elegida; la implementación completa de Apartar no entra aquí. No se escriben `product/app/src/ui/Clients*`, perfiles, Club, push ni rutas de clientes.

## Impact

Cambios previstos en `product/app` (UI Web de Cotizar/Mis cotizaciones, piezas de tarjeta/foto, estilos acotados y pruebas), `product/shared` (entidad/proyección `quoteMarks118`, lectores puros de filtros/estado, contrato de Papelera y diccionario), `product/server` (validación/transporte de la entidad lateral en el mismo sync, permisos, respaldo/retención tolerantes y pruebas de ambas versiones) y documentación de flujos/diseño/pruebas. Sin dependencias nuevas: se reutilizan React Native Web, Expo, librerías existentes, tokens de #643 y contratos de `repository`, `quote-options117`, `quote-draft117`, `budget117`, `ReviewQuote117.web`, `Answer117.web`, `bin555` y `ConnectedQuote117`.

## Riesgos y rollback

- **Perder receta u opción al abrir desde ramo, clienta o historial:** reutilizar el binding/scope de opción y probar guardado, cierre, recarga y reintento; rollback apaga el escritor nuevo y conserva el borrador guardado.
- **Perder filas en clientes v1.17 por campos nuevos en `quote`:** evitar cualquier campo nuevo en `quote`; la entidad lateral no toca el registro canónico y se prueba con el lector/diccionario v1.17 y con el motor de sincronización antiguo.
- **Dos mecanismos de estado o una Papelera paralela:** una sola proyección de marcas compone #635 (`discard117`), archivo y Papelera; una sola Papelera en Más (F10, #648); acción visible en Mis cotizaciones, sin destino ni filtro nuevos.
- **Confundir estados anteriores con los filtros finales:** derivar filtros con función pura y mapear los cinco estados más `answer117` sin reescribir; probar lectura y escritura mixta.
- **Compartir datos internos o duplicar escrituras:** probar payload externo con costos/márgenes/notas/foto privada ausentes y reintento con el mismo `opId`/revisión.
- **Superficie paralela #645:** mantener cambios en Cotizar/Mis cotizaciones y no editar archivos de Clientes/Club/push; revisar diff por rutas.

**Rollback:** apagar el escritor de `quoteMarks118` y revertir la capa Web v1.18; las cotizaciones canónicas no cambiaron y los clientes v1.17 siguen leyendo y editando con normalidad. Las filas laterales quedan inertes y recuperables si vuelve a desplegarse v1.18; el rollback completo de Worker puede conservarlas en `records` porque el respaldo las copia y la retención no las necesita. No hay migración que deshacer ni purga que ejecutar. Verificar contratos sobre registros de ambas versiones y repetir casos de entrada, reintento, privacidad y Papelera.

## Non-goals

- Implementar o rediseñar Apartar, Agenda, Clientes, ficha, Club, Catálogo/Administrar ramos, Ajustes y push.
- Crear una Papelera paralela de cotizaciones, un destino nuevo en Más o un séptimo filtro en Mis cotizaciones.
- Purga automática, vaciado de Papelera, limpieza retroactiva o cambio de retención.
- APK, capturas/datos reales en Git, adjuntos privados, publicación o despliegue.
- Modificar `product/` en esta fase de propuesta.
