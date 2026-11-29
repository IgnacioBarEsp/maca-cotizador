## Context

El borrador se redactó del 27 al 28 de noviembre de 2026 a partir de fichas de fuentes verificadas y de una lectura de solo lectura del repositorio. El 28 por la tarde se actualizó tras integrar el cotizador (#112, PR #119) y el capítulo III (#115, PR #117), que cambiaron el estado de varios gates y agregaron el contrato visual.

## Goals / Non-Goals

**Goals:**
- Versionar el capítulo con sus referencias verificadas.
- Mantener la coherencia con los capítulos I a III, incluida la numeración 4.1 a 4.8 del capítulo III.

**Non-Goals:**
- Redactar los capítulos V y VI.
- Reportar resultados medidos de la sesión con las floristas o del piloto.

## Decisions

1. **El método se ilustra con hechos del propio proyecto.** El ejemplo de cambio es uno archivado (#110), el gate de deuda de CI ilustra la deuda técnica, y el contrato visual ilustra cómo una observación del residente al revisar la app en el teléfono se vuelve regla verificable.
2. **Lo programado se distingue de lo hecho.** La sesión del 2 o 3 de diciembre, el piloto y la capacitación se presentan como programados; sus resultados van al capítulo VI.
3. **Las normas que respondieron 403 no se citan como fuente de contenido.** ISO/IEC/IEEE 29148 se omite; ISO 9241-210 se trata como en el capítulo I, solo por título y objeto.
4. **Las horas reales no se inventan.** El capítulo describe la bitácora privada y el plan de horas sin cifras reales.
5. **Las referencias del capítulo van en su propia sección** de `referencias.md`; la lista alfabética única se arma al compilar la versión final.

## Risks / Trade-offs

- Algunas fuentes oficiales (ISO) responden 403 a la consulta automática; se citan solo para lo que se pudo verificar.
- El capítulo describe un proceso que sigue en curso; las tablas de cronograma y validación se actualizan al cerrar las sesiones de diciembre.
