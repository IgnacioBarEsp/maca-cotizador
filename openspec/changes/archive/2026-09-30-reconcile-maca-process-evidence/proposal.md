## Why

Entre el 1 y el 28 de septiembre de 2026, MACA compartió videos, audios, capturas de sus políticas y una hoja de pedido de plataforma. Con eso se puede observar, de principio a fin, cómo cotizan y surten pedidos. Ese material:
- aclara la regla de precios, que era el bloqueo principal de #25/#46;
- revela necesidades que el deck no contemplaba (historial de clientes, recordatorios, folio y comprobante, pedidos de un canal externo);
- expone contradicciones en sus políticas publicadas.

La visión versionada (D-001 a D-011, promesas, requisitos, backlog de 500 horas y discovery) es anterior a todo esto. Si no se reconcilia ahora, el ADR #88 y el modelo de datos se diseñarían contra supuestos ya superados.

Este cambio ejecuta el issue [#90](https://github.com/IgnacioBarEsp/maca-cotizador/issues/90), dentro del plan maestro Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Parte de un spec privado aprobado por Ignacio el 29 de septiembre de 2026: entrevista de 21 preguntas, red team de 13 hallazgos y 33 decisiones. Por pedido de Ignacio incluye además los entregables de UX de #30, que ahora abarcan a los clientes de la florería.

## What Changes

- **Evidencia E-007 sanitizada**, que documenta:
  - el flujo AS-IS de cotización y pedido;
  - la semántica de precios: las etiquetas "80/100/75 %" son márgenes ×1.8/×2.6/×1.75 sobre el costo y el precio final lo decide la usuaria;
  - las políticas publicadas y sus contradicciones;
  - los hallazgos de la hoja de cálculo.

  No incluye nombres, teléfonos, domicilios, mensajes de tarjeta, datos de salud ni precios por material.
- **Decisiones D-012 en adelante** en [03-decisions](../../../../docs/residencia/03-decisions.md). D-004 queda **sustituida** por la ficha mínima de cliente y su texto original se conserva como historia.
- **Registro de promesas y requisitos:**
  - lo que entra al alcance: precio con referencias y precio final humano, ficha mínima de cliente, agenda con avisos locales, folio y comprobante del pedido, pedidos de canal externo, reglas operativas configurables, imagen de referencia, cotizar por presupuesto por rango de referencias y protección de datos;
  - lo condicionado: el enlace público de seguimiento se suma al catálogo público;
  - el "fuera de alcance" se actualiza: sin puntos, cupones, campañas ni créditos a favor, y sin integración con plataformas.
- **Historia, discovery y guías:** actualizar historia y discovery (los insumos del ADR #88) y revisar las seis guías.
- **Horas:** redistribuir 46 horas oficiales sin cambiar el total de 500.
- **Entregables de UX** en `docs/residencia/ux/`, basados en evidencia:
  - protopersonas: las usuarias primarias y arquetipos de clientes;
  - mapas de empatía: uno general y uno por arquetipo;
  - journeys AS-IS con sus puntos de contacto futuros;
  - historias de usuario con criterios de aceptación.
- **Protección de fuentes privadas:**
  - la regla de `.gitignore` y el hash de `.project-constructor/state.json`, ya aplicados en local;
  - una validación en `scripts/check-residency-state.mjs` que falla si una ruta privada se vuelve rastreable, con su caso negativo en `scripts/check-residency-state.test.mjs`.
- **Reestructura del backlog y del Project #2**, con aprobación explícita de la lista exacta:
  - los issues vigentes se reescriben conservando su Historia Original y agregando Enriquecida;
  - los obsoletos se cierran como *not planned*, con enlace al reemplazo;
  - se crean los issues nuevos;
  - no se borra ningún issue.
- **Preguntas mínimas a MACA (D-027 a D-030), decididas por Ignacio el 29 de septiembre de 2026:**
  - El Google Form preparado no se envía y no se pide acceso al Sheet.
  - Cada pregunta se resuelve con evidencia o por diseño, como supuesto reversible, y queda registrada en E-007.
  - MACA solo confirma los plazos de retención propuestos en la capacitación (#70), y revisa lo precargado en la prueba del prototipo (#35).
  - El borrador del Form se conserva como antecedente en `maca-form-draft.md`.
  - Los ajustes de issues que se derivan se ejecutan con aprobación de la lista exacta.

No hay código de producto, dependencias, proveedores, cuentas, costos, licencias ni secretos. El change no agrega horas oficiales; las horas reales se tomarán de la bitácora privada de Ignacio.

## Capabilities

### New Capabilities

- `maca-process-reconciliation`: incorporar evidencia privada de MACA como hallazgos sanitizados y decisiones trazables. Abarca:
  - entregables UX basados en evidencia que incluyen a los clientes;
  - las dudas con MACA: se resuelven con evidencia o por diseño como supuestos reversibles, y solo queda pendiente lo que únicamente MACA puede decidir;
  - una reestructura del backlog que conserva la trazabilidad.

### Modified Capabilities

- `residency-source-of-truth`: el requisito *Findable sanitised residence context* deja de hablar de "la única posibilidad pública condicionada". Ahora distingue varias posibilidades condicionadas (catálogo público y enlace de seguimiento) y exige que los entregables UX sean localizables.
- `residency-document-maintenance`: el requisito *Private source boundary* agrega que una carpeta privada dentro del árbol de trabajo debe estar ignorada por Git y verificada por el validador de residencia.

## Impact

- **Documentación:**
  - nueva E-007, más `docs/residencia/00` a `07` y las seis guías;
  - nuevo `docs/residencia/ux/`;
  - índice de residencia y README raíz, solo si hace falta un enlace.
- **Tooling:** `scripts/check-residency-state.mjs` y su prueba. También `.gitignore` y `.project-constructor/state.json`; este último solo lo actualiza el sync del constructor.
- **GitHub:** issues y campos del Project #2, siempre después de aprobar la lista exacta. Es una mutación remota con gate humano.
- **Dependencias:** ninguna abierta. El ADR #88 dependerá de este change.
- **Riesgos:**
  - que un dato privado se filtre en la evidencia o en los entregables UX;
  - romper la suma de 500 horas;
  - presentar alcance nuevo como si ya estuviera terminado.

  La mitigación es búsqueda dirigida de datos privados, verificación de la suma antes y después, distinción explícita entre promesa, condicionado y fuera de alcance, y revisión adversarial independiente.
- **Rollback:**
  - revertir el PR del change: documentos, UX, validación, `.gitignore` y `state.json`;
  - reabrir los issues cerrados y restaurar sus cuerpos desde el historial de ediciones de GitHub;
  - las fuentes privadas no se tocan.
