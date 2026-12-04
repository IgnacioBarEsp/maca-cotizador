# Línea base de Vista previa de cotización

El corte parte de `3a30373` (`origin/main`), DoR 13/13 en `#172`, con decisión explícita de Ignacio del 2 de diciembre de 2026 eligiendo A en vista previa de cotización.

- `product/app/src/ui/QuoteShareScreen.tsx`: muestra cabecera con etiquetas redundantes (`Tag`, «Así la verá tu cliente.», aviso verde bajo tarjeta), botón primario relleno para «Compartir», lista de botones independientes para respuestas en `enviada` con menú «Otras opciones» colapsable y confirmación en `Card` blanco separado, sin proteger cierres/ediciones abiertos ante cambios concurrentes de estado.
- `product/app/src/quote/actions.ts`, `share.ts`, `repository.ts`: lógica compartida de transición, tarjeta pública y guardado de ramo sin cambios de dominio.
- Las pruebas del corte pasan 477 Vitest + 9 Node en App y 107 en Shared. [Evidencia E-030](../../../../docs/residencia/evidence/E-030-quote-preview-share-next-to-card.md).
