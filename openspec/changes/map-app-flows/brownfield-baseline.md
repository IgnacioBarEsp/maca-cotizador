# Línea base: flujos de la app al 9 de diciembre de 2026

Fuente: el `main` con #216 y #218 fusionados, antes de este change.

| Fuente | Antes |
|---|---|
| Mapa de flujos versionado | No existía. `03-journeys.md` y `04-historias-de-usuario.md` describen la intención de antes de programar |
| Fase A de alma v2 (#127) | Mapa de tareas, recorrido de 100 pasos y hallazgos, en una carpeta privada ignorada |
| Pantallas | 24 componentes dibujan `Screen` o `BackBar` o son raíz de pestaña; ninguna prueba sabe a qué tarea pertenecen |
| Acciones que borran o mueven dinero | 35 etiquetas en `src/ui`, `src/shell`, `src/quote` y `src/order`; 4 sin confirmación ni «Deshacer» |
| `08-protocolo-de-diseno.md` | 104 líneas; el paso 0 no nombra el flujo |
| Skills de `.project-os/skills.json` | 3, activas desde #218; ninguna de flujos |
| Suite de `product/app` | Sin prueba de flujos |

## Derivas registradas

1. **Flujos que faltan.** Las historias piden F-03 (desde cero o desde la foto), F-04 (por presupuesto) y el pedido de la plataforma. En `main` dicen «Muy pronto» y no tienen pantalla, así que el mapa los nombra como ausentes.
2. **Etiquetas que cambiaron desde la mañana del 9 de diciembre.** Por ejemplo, «Pasar a producción» ahora es «Empezar a armar». Los toques no cambiaron, y el mapa usa los textos del 9 por la noche.
