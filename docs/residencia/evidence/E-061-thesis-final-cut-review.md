# E-061 — Corte adversarial de la tesis y revisión de sus correcciones (#258)

Fecha: 11 de diciembre de 2026. Issue: [#258](https://github.com/IgnacioBarEsp/maca-cotizador/issues/258). Change: `correct-thesis-final-cut`.

## Resultado

Dos revisiones de solo lectura, cada una en contexto limpio. Los informes completos se conservan fuera del repositorio.

| Revisión | Alcance | Hallazgos | Cierre |
|---|---|---|---|
| Corte adversarial (10 dic) | Borrador del F7 contra `715a1b0` | 1 Blocker, 13 Majors, 18 Minors y 7 preguntas | Majors corregidos en `55a0a8e`, con seis ajustes tras contrastar la fuente |
| Revisión independiente de las correcciones (11 dic) | `55a0a8e` contra `715a1b0` | 0 Blockers nuevos, 2 Majors, 9 Minors y 1 pregunta | Majors y Minors corregidos en `7e351c7` y `2bcd34c` |

- **Major 1 corregido:** el trabajo sin conexión (objetivo 7) queda «Parcial» también en los equipos de prueba, igual que en la Tabla 5.2. Se alinearon las conclusiones, el Anexo E y el capítulo VI.
- **Major 2 corregido:** estaba en un texto de respaldo que no se versiona. Ese texto ya no anuncia como futura la medición que no se hizo, y aplica limpio sobre `2bcd34c`.
- **Pregunta resuelta:** el domicilio de la tienda sí consta en los formatos de la residencia; la oración se conserva.

Quedan 0 Majors. El Blocker del corte son las 19 marcas «[pendiente…]»: no impiden archivar este change, que las declara como no objetivo, pero sí impiden entregar el F7.

## Comprobaciones

- Exportador: 10 pruebas aprobadas y 0 fallas. Una exige que cada tabla y figura se mencione antes de aparecer.
- PDF de 165 páginas, revisado visualmente: ninguna palabra larga de las tablas cortada, ninguna tabla con una sola fila antes del salto y ningún porcentaje partido. Conserva los huecos que dejan las figuras grandes.
- Referencias sin uso: 0. Secciones citadas sin destino: 0.

## Límites y pendientes

- **SKIP — versión en Word:** se genera, pero no se revisó página por página.
- **Ignacio o MACA:** agradecimientos, medición (#66), manual de usuario y carta firmada. Son las 19 marcas.
- **Ignacio:** si la autorización del sitio público es escrita y cuánto detalle dar sobre el uso de asistentes externos.
- **Asesor interno:** formulación de las hipótesis, estilo de citas y ubicación del rubro 18.
- Los rediseños que aún no están en `main` no se describen; al fusionarlos hay que actualizar las secciones 5.5.11 y 6.6.

## Rollback

Revertir el PR del change restaura la tesis, el exportador, la historia y la guía 04; la portada y el PDF privados no están en Git.
