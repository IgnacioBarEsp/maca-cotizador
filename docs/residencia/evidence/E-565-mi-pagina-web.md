# Mi página del taller · #565

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/565) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Diseño](../../../openspec/changes/connect-workshop-page-web-v117/design.md).

## Elección previa

P-113. Mi página web v1.17: réplica del HTML v1.17 (v1.17 único diseño). La pantalla sigue `design.md` y las funciones puras de `page117.ts` y `page-prices117.ts`; no se copiaron archivos privados al repositorio. El registro de flujos es F-21 y las retiradas de reseña y publicación quedan en `guarded` con «Deshacer»; «Quitar foto» solo cambia el borrador hasta «Guardar cambios».

## Resultado

- Inicio «Mi página» con «Vista previa», nota de publicación, controles de «Precios «Desde»», las cinco filas con miniatura y conteos, y «¿Qué puedo cambiar?».
- Editores de Ramos y precios, Vitrina 3D, Fotos de Nosotras, Reseñas y Blog y redes, con mostrar u ocultar, campos, imágenes por el pipeline existente, vista previa local en `iframe` con `sandbox="allow-same-origin"` y los mensajes de estado de `page-prices117`.
- Más › Mi página y la ficha del ramo › «Ver en Mi página» (`pageEdit <id>`) abren Mi página; el guardado usa `loadPage117`/`savePage117` sobre la revisión leída, reaplica operaciones de lista y pregunta cuando ambos teléfonos cambiaron el mismo dato escalar, con el guard `datesLive117`/`datesWrite117` de #547.
- Sin permiso de catálogo la pantalla queda en solo lectura y Más explica el permiso en lugar de abrirla.
- «Probar publicación», «Restablecer página», «Restablecer apartado» y la nota del inicio de la demo se anotaron en `descartadas.md`; no se replican.

## Pruebas

- `npx tsc --noEmit` en `product/app` y `product/shared`: PASS.
- `npx vitest run src/ui/MyPage117.test.ts src/page/pageStore117.test.ts`: PASS (15 pruebas). Cubren inicio, vista previa local, editar y guardar, ocultar y mostrar, mensajes de precios con pausa por costo sin revisar, pregunta y aviso de revisión obsoleta y solo lectura sin permiso de catálogo.
- `npx vitest run src/ui/More117.test.ts`: PASS (2 pruebas). Cubren abrir Mi página desde Más y el aviso de permiso de catálogo.
- `npx vitest run` completo en `product/app`: PASS (194 archivos, 2455 pruebas).

## Pendiente

- Hot-patches 1 a 3 de `hot-patch.md` (`dictionary.ts`, `sync.ts`, `retention.ts`) y configuración de despliegue del parche 4: no se tocaron en este encargo. Mientras falte el parche 1, el servidor rechaza `page117` y `pagePosts117` como campos desconocidos; la app ya los valida con las funciones compartidas.
- Tareas 3.2, 4.1, 4.2 y 5.1: función de Pages y lectura en la landing, prueba entre sesiones, QA visual en WebKit/Edge y revisión adversarial independiente.

## Recuperación

Si algo de Mi página no debe verse, ocultar el ramo, reseña o publicación en la app y volver a guardar; lo oculto se conserva y sale de la respuesta pública. Si el guardado falla, recargar y aplicar de nuevo la operación. Ver [límites](../descartadas.md).
