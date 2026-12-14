# Experiencia de usuario — MACA

Estos entregables resumen **quién usa el sistema, a quién afecta y qué necesita cada uno**, a partir de evidencia observada. Cada documento respalda decisiones de diseño concretas. No se crean documentos para llenar una lista.

Actualizado: **9 de diciembre de 2026**. Desde #216, 08 es la única fuente de diseño; 07 y 09 son historia. El plan de experiencia de #110 incorpora el guion de sesión de #112. Los entregables 01 a 04 son del 29 de septiembre (#90) y cubren el issue #30.

## Entregables

| Documento | Contenido | Decisiones que respalda |
|---|---|---|
| [01 Protopersonas](01-protopersonas.md) | Usuaria primaria, cuatro arquetipos de clientes y la persona de tienda | D-012 a D-022 |
| [02 Mapas de empatía](02-mapas-de-empatia.md) | Mapa general y uno por arquetipo: dice, piensa, hace, siente | D-013, D-015, D-016, D-018 |
| [03 Journeys](03-journeys.md) | Recorridos AS-IS con emociones y oportunidades | D-012, D-015, D-016, D-017 |
| [04 Historias de usuario](04-historias-de-usuario.md) | Historias con criterios de aceptación enlazados a requisitos y decisiones | Requisitos de [02](../02-requirements.md) |
| [05 Plan de experiencia](05-plan-de-experiencia-maca.md) | Dirección B, glosario, flujos, definición de terminado y guion de la prueba con MACA | D-045 a D-047 |
| [06 Evaluación de herramientas de diseño](06-evaluacion-herramientas-diseno.md) | Decisiones de movimiento, hápticos y web móvil aplicadas al cotizador | D-047 |
| [07 Contrato visual](07-contrato-visual.md) | **Histórico.** La tarjeta del cliente como norma y las piezas compartidas de noviembre | D-046 |
| [08 Sistema de diseño](08-protocolo-de-diseno.md) | **La única fuente para diseñar la app:** tokens, diez reglas, patrones con su alcance y cómo se diseña en dos rondas | #216 |
| [09 Aprendizajes de #121](09-aprendizajes-121.md) | **Histórico.** Lo que se aprendió diseñando Precios y descuentos | #121, #154 |
| [11 Galería de variantes](11-galeria.md) | Cada pantalla con su número fijo (P-NN), sus variantes, la elegida, quién la eligió y por qué. Ignacio cambia cualquier elección cuando quiera | #227 |
| [10 Flujos](10-flujos.md) | Las tareas de la app: pasos, toques, dónde ocurre cada acción y cómo se vuelve atrás de lo que borra o mueve dinero. Lo vigila `flowContract.test.ts` | #219 |
| [13 Referentes de apps](13-referentes-apps.md) | Doce apps premiadas o muy queridas, sus patrones y una tabla de MACA contra ellas por tema y por pantalla, con esfuerzo y prioridad para el piloto | #362 |
| [14 Gestos por plataforma](14-gestos.md) | Inventario de deslizar, mantener presionado y clic; reglas y tabla por pantalla y plataforma, siempre con camino visible | #357 |
| [15 Leyes de UX](15-leyes-ux.md) | Las nueve leyes (Jakob, Hick, Fitts, Von Restorff, Doherty, Miller, gradiente de meta, estética y pico y final) contra cada pantalla, con severidad, tipo de arreglo y lo que ya está en curso | #349, #353 |

El [guion de cinco encargos desde un ramo](05-plan-de-experiencia-maca.md#plan-10--validación-con-maca) compara la hoja y la app. [E-015](../evidence/E-015-build-quoter.md) registra las pruebas locales, la API de QA con dos cuentas y la CPU del Worker.

## Método

- **Fuentes.** Hallazgos sanitizados de [E-007](../evidence/E-007-maca-process-reconciliation.md): videos y audios del proceso, capturas, nota a mano, políticas y testimonios de Instagram, hoja de la plataforma de afiliación, y audios y video sobre el cotizador recibidos el 10 de agosto.
- **Citas.** Cada afirmación cita su hallazgo con la forma `E-007 H<n>`. Si no tiene evidencia, se marca **[Supuesto]** y se valida en las pruebas de usabilidad (#35, #63). Por la decisión D-027 no se envían cuestionarios a MACA.
- **Estructura.** Se adapta la de los ejercicios del curso de Interacción Humano-Computadora:
  - protopersona: cita, objetivos, historia y frustraciones;
  - mapa de empatía: dice, piensa, hace y siente;
  - journey: fases, tareas, emociones y oportunidades;
  - historia: "Como… quiero… para…".

  No se copian nombres, personajes ni contenido del ejemplo académico.
- **Formato.** Markdown versionado, para revisarlo en PR. Si el reporte final lo requiere, se puede exportar a una versión visual.

## Reglas de privacidad

- **Personas reales.** La usuaria primaria representa el **rol** que comparten Mayra y Stephanie. No incluye edad, familia, salud ni otros datos personales. La evidencia no muestra diferencias relevantes entre ellas para el diseño, por eso hay una sola persona primaria.
- **Clientes.** Los clientes aparecen como **arquetipos de comportamiento**. No hay nombres, usuarios de redes, teléfonos, domicilios, condiciones de salud ni frases literales que permitan identificar a alguien. Las citas de los arquetipos son paráfrasis ilustrativas y se marcan como tales.
- **Persona de tienda.** Se describe solo por su función.
- **Montos.** No se usan montos reales ni precios de materiales.

## Cómo usarlos

1. **Antes de diseñar una pantalla o flujo:** revisar el journey de la persona afectada y las oportunidades que cita.
2. **Antes de aceptar un requisito nuevo:** comprobar que responde a una historia o a un dolor con evidencia. Si no, es un supuesto.
3. **En las pruebas de usabilidad:** usar las historias y sus criterios como tareas observables.
