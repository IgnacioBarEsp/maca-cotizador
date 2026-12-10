Originating issue: [#216](https://github.com/IgnacioBarEsp/maca-cotizador/issues/216).

Dependencias: parte del `main` que dejó #217 (PR #221). #214 y el PR #215 se cerraron sin fusionar (decisión 4). El PR #213 (#208) ya estaba fusionado y fija el subrayado con lápiz.

## Why

Al 9 de diciembre de 2026, un agente que diseñaba una pantalla cargaba siete capas de reglas:
- la sección «Design gate» y sus espejos;
- la regla por ruta `ui-design`;
- el `GATE` del hook;
- 07, 08 y 09;
- las reglas privadas R1 a R28.

Se contradecían en 8 temas: superficies, botón, serif, moño, editable, presupuesto, dónde se captura y si las pruebas eran compuertas. Además, el hook `Stop` bloqueaba el turno sin una prueba en frío que no medía lo que Ignacio ve.

## What Changes

- `08-protocolo-de-diseno.md` pasa a ser el sistema completo, en 104 líneas después de la revisión adversarial: tokens, diez reglas, patrones con columnas «Sí» y «No», cómo se diseña y notas locales.
- `07-contrato-visual.md` y `09-aprendizajes-121.md` reciben el aviso «Histórico; no se usa para diseñar». `docs/residencia/ux/README.md` lo refleja.
- La sección «Design gate» de `.project-os/instructions.md` baja a 5 líneas. La regla `ui-design` de `.project-os/path-rules.json` baja a 3 instrucciones. La skill de revisión de `.project-os/skills.json` deja de pedir la prueba en frío. Los espejos se regeneran con `project-os sync`.
- En `scripts/design/hooks.mjs`, `GATE` baja a 5 líneas. Se retiran `onStop`, su bloqueo y el archivo de estado que solo él leía. El aviso de edición ya no pide la prueba en frío. `DESIGN_WORDS` pierde «regla», «color», «fila», «ui», «tarjeta» y «se ve», reconoce las palabras con acento y suma el vocabulario de 08.
- `scripts/check-residency-state.mjs` pide a los changes `ui` creados desde el 9 de diciembre la tabla «Revisión visual», con las cuatro preguntas respondidas y la elección de Ignacio sin «pendiente». Los anteriores conservan su regla, y un change sin fecha `created:` válida falla.
- Delta en `product-experience`:
  - tres requisitos citan 08 en vez de 07 y dejan de exigir tarjetas de papel y el panel crema dorado;
  - un cuarto deja de exigir botones llenos, líneas en las filas de acción y avisos dorados.
- Evidencia [E-043](../../../docs/residencia/evidence/E-043-consolidate-design-system.md):
  - la tabla de las 8 contradicciones;
  - la auditoría de `designContract.test.ts`;
  - el antes y después;
  - la ronda 1 de la Agenda.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: las pantallas siguen 08; sin tarjetas de papel ni panel crema dorado.

## Impact

- **Archivos:**
  - `docs/residencia/ux/` (07, 08, 09 y README);
  - `.project-os/instructions.md`, `path-rules.json` y `skills.json`, con sus espejos;
  - `scripts/design/hooks.mjs` y su prueba;
  - `scripts/check-residency-state.mjs` y su prueba;
  - la spec `product-experience`;
  - E-043 y la historia.
- **Riesgos:**
  - sin la prueba en frío obligatoria, la única revisión antes de Ignacio es la del agente que diseñó; la revisión adversarial conserva su mitad de diseño;
  - diez reglas dejan fuera casos; van como notas locales.
- **Rollback:** revertir el PR. No hay datos, servicios ni dependencias.
- **No objetivos:**
  - cambiar pantallas o pruebas de la app (fase C de #127 y #141);
  - borrar `design:cold-open`;
  - reescribir el contenido histórico de 07 y 09.
