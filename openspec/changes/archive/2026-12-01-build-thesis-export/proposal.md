Originating issue: [#159](https://github.com/IgnacioBarEsp/maca-cotizador/issues/159).

## Why

Los capítulos I a V y la bibliografía están en Markdown. Pandoc y LibreOffice ya están instalados. El Anexo XXVIII fija los rubros y el ejemplo del ITESZ orienta la maquetación. El [plan de la tesis](../../../docs/residencia/tesis/README.md) define el alcance de esta entrega.

## What Changes

Versionar la exportación reproducible de la tesis a DOCX y PDF con preliminares, pruebas y una plantilla neutra.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-thesis`: Versionar la exportación reproducible de la tesis a DOCX y PDF con preliminares, pruebas y una plantilla neutra.

## Impact

Superficie `documentation`. Depende de los capítulos y fuentes integrados hasta [#158](https://github.com/IgnacioBarEsp/maca-cotizador/pull/158). Quedan fuera los resultados con MACA, las conclusiones y el PDF final.

Revertir el script, la plantilla y la regla de ignorado. Verificar que las fuentes Markdown conservan su contenido.
