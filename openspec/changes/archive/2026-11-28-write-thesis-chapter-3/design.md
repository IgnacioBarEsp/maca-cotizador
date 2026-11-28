## Context

El borrador se redactó del 27 al 28 de noviembre de 2026 a partir de fichas de fuentes verificadas y del ADR-001. Una primera revisión adversarial independiente encontró 1 Blocker y 12 Majors; tras corregirlos, una re-verificación dejó 20 hallazgos resueltos, 7 parciales menores y ninguno nuevo de peso.

## Goals / Non-Goals

**Goals:**
- Versionar el capítulo con sus referencias verificadas.
- Mantener la coherencia con los capítulos I y II.

**Non-Goals:**
- Redactar los capítulos IV a VI.

## Decisions

1. **Los factores de la empresa no se reproducen.** El capítulo II ya lo establece; el III usa «los factores de referencia que define la empresa» y cita D-012.
2. **El precio por costo se fundamenta en una fuente abierta verificada.** OpenStax, *Principles of Marketing* (2023), sección 12.3, sustituye a Kotler y Armstrong (2018), cuya página no se pudo verificar; la referencia reservada se retira.
3. **La ley de datos personales se cita por artículo y sin afirmar cumplimiento.** El texto vigente se leyó completo; las decisiones del proyecto se presentan como apoyos técnicos a los principios.
4. **ISO 9241-210 se trata como en el capítulo I:** solo título y objeto.
5. **Las referencias del capítulo van en su propia sección** de `referencias.md`; la lista alfabética única se arma al compilar la versión final.

## Risks / Trade-offs

- Algunas fuentes oficiales (ISO, ACM) responden 403 a la consulta automática; se citan solo para lo que se pudo verificar.
