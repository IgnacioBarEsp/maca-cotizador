# Residencia MACA — contexto del producto

Este directorio es la fuente de verdad legible para personas y asistentes de IA sobre la residencia de MACA D'tallitos. Complementa el tablero de GitHub; no reemplaza el código, las especificaciones activas ni la evidencia verificable.

Actualizado: **28 de agosto de 2026**. Alcance oficial: 14 de julio a 18 de diciembre de 2026, con **500 horas oficiales estimadas**.

## Lectura recomendada

1. [Contexto y fuentes](00-context-and-sources.md): problema, alcance y cómo tratar los insumos de la florería.
2. [Promesas del producto](01-promise-registry.md): qué se entregará y qué sigue siendo una posibilidad condicionada.
3. [Requisitos de trabajo](02-requirements.md): comportamiento esperado sin adelantar tecnología.
4. [Decisiones vigentes](03-decisions.md): acuerdos tomados y decisiones técnicas todavía pendientes.
5. [Historia verificable](04-history.md): hechos ya ocurridos, sin confundirlos con funcionalidades terminadas.
6. [Backlog y horas](05-backlog-and-hours.md): 500 horas oficiales contadas una sola vez.
7. [Sistema de evidencia para el reporte](06-report-evidence-system.md) y la carpeta [evidence](evidence/README.md).
8. [Discovery técnico](07-technical-discovery.md): alternativas, resultado del spike y gates antes de seleccionar arquitectura.
9. [E-004 — spike Expo universal](evidence/E-004-expo-universal-sync-spike.md): evidencia web y protocolo pendiente para dispositivos físicos.

## Regla simple de alcance

- Todo lo interno presentado en el deck final es una **promesa real**: catálogo, recetas, cotizador, cotizaciones, pedidos, seguimiento, registro de pagos, resumen de materiales y reportes de temporada.
- La página pública para clientes es un **intento condicionado**, no una promesa: solo se intentará si la parte interna queda bien terminada.
- No se manejan etiquetas intermedias como “demostrativo”, “por validar” o “comprometido” para maquillar el alcance. Si aparece una duda, se registra como decisión pendiente con su pregunta concreta.

## Privacidad y límites

Las recetas, costos, fotografías, contactos, audios y archivos originales permanecen fuera de Git. Aquí se conserva únicamente una descripción sanitizada de su estructura, procedencia y uso autorizado. No se incluye información de clientes ni secretos en issues, commits, PRs o evidencia pública.

## Cómo se trabaja

Cada cambio relevante sigue el flujo SDD del repositorio: issue → preparación → propuesta OpenSpec → implementación → pruebas y revisión adversarial → archivo/sincronización → PR/CI → cierre. Las decisiones de arquitectura, incluyendo la tecnología final, solo se tomarán durante discovery y quedarán registradas.
