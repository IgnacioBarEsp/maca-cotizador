Originating issue: [#159](https://github.com/IgnacioBarEsp/maca-cotizador/issues/159).

## 1. Implementación

- [x] 1.1 Verificar issue, Project y dependencias. El gate de propuesta dio 13 PASS y 0 FAIL.
- [x] 1.2 Implementar, probar y revisar la exportación. Generar un DOCX y PDF de prueba y cotejar el formato.

## 2. Calidad y cierre

- [x] 2.1 Registrar OpenSpec 18/0, residencia PASS, sync estable, tres pruebas del exportador y los tres índices paginados (26 tablas, 11 figuras) en el PDF carta de 117 páginas. La salida se verificó como ignorada.
- [x] 2.2 Registrar la revisión adversarial y corregir sus hallazgos de cierre. El registro de abajo identifica el commit de cada corrección.
- [x] 2.3 Capturar la deuda y ejecutar la compuerta de archivo. La deuda se capturó como `clean` en `.project-os/debt/assessments/build-thesis-export.json` y la compuerta se ejecutó antes del archivo.

## Revisión adversarial del 30 de noviembre de 2026

La revisión independiente sobre `00b6c7c` registró 0 Blockers, 3 Majors, 4 Minors y 0 Questions. Se aplicaron siete correcciones en `1440f9c`. La exportación regenerada tiene 117 páginas carta: portada sin número, preliminares en romanos i–ix, cuerpo desde 1, margen izquierdo de 3.0 cm en preliminares y 2.5 cm en el cuerpo. El índice general muestra primero Figuras y después Tablas, y ambas entradas enlazan a su página. Se conservaron 89 enlaces URI externos y 146 destinos internos; la bibliografía ya no contiene URL del repositorio privado. Las seis pruebas del exportador pasan.

| ID | Corrección o pendiente | Commit |
|---|---|---|
| B-01 | Los ejecutables se resuelven por `PATH` y por las variables `THESIS_PANDOC`, `THESIS_LIBREOFFICE` y `THESIS_UNO_PYTHON`, con diagnóstico propio por herramienta. | `1440f9c` |
| B-02 | La publicación respalda el par anterior, lo restaura si falla la segunda sustitución y se serializa con un bloqueo en `dist/`. | `1440f9c` |
| B-03 | La portada queda sin número, los preliminares usan romanos y el cuerpo reinicia en 1; los índices se actualizan tras el cambio. LibreOffice no escribe etiquetas de página en el PDF y la limitación quedó documentada. | `1440f9c` |
| B-04 | Los preliminares usan 3.0 cm de margen izquierdo y el cuerpo conserva 2.5 cm. | `1440f9c` |
| B-05 | La portada admite `documento` y `periodo`; el encabezado institucional, el periodo y los logotipos quedan como pendiente explícito con el ITESZ, sin inventar datos. | `1440f9c` |
| B-06 | Los índices auxiliares aparecen como Figuras y luego Tablas, y ambos son entradas navegables del índice general. La Introducción general queda cubierta por el ensamblado cuando exista el archivo. | `1440f9c` |
| B-07 | Los enlaces relativos se convierten en anclas internas, los externos conservan su URL, las URL sueltas de la bibliografía se enlazan y los vínculos al repositorio privado se retiran. | `1440f9c` |
