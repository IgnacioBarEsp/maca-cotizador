## Context

Los capítulos I a V y la bibliografía están en Markdown. Pandoc y LibreOffice ya están instalados. El Anexo XXVIII fija los rubros y el ejemplo del ITESZ orienta la maquetación.

## Decisions

Se ensamblan los capítulos disponibles en un orden explícito y se conservan las citas autor–año y las entradas bibliográficas verificadas. El DOCX usa una plantilla neutra. LibreOffice actualiza los índices y exporta el PDF sin interfaz. Los datos de portada se suministran por separado y la salida permanece ignorada.

## Risks / Trade-offs

Se comprueban la presencia de fuentes, la correspondencia con la evidencia y el tratamiento de datos privados antes de versionar. La entrega declara sus límites.

## Rollback

Revertir el script, la plantilla y la regla de ignorado. Verificar que las fuentes Markdown conservan su contenido.
