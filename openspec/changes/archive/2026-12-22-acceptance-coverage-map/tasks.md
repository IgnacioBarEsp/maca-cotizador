## 1. Inventario

- [x] Incorporar los dos WIP sobre la línea base indicada.
- [x] Inventariar los escenarios activos con su referencia comprobable o «sin cobertura».

## 2. Verificación

- [x] Verificar el mapa en Node, incluidos casos negativos de inventario y citas.
- [x] Validar el cambio con OpenSpec estricto y comprobar los enlaces y la navegación.
- [x] Revisar las referencias y registrar la validación y el procedimiento de rollback en `readiness.json`.
- **Sin hacer, cancelada al cerrar (21 dic).** Verificar el DoR remoto y completar la revisión adversarial independiente. **Motivo:** No quedó registro de esa revisión. El mapa y su verificador siguen en uso, y la CI los corre en cada cambio (13 comprobaciones en verde en el PR #340).
- **Sin hacer, cancelada al cerrar (21 dic).** Actualizar el mapa con el delta al sincronizarlo, ejecutar `npm run sdd:ready:archive -- --change acceptance-coverage-map --run-local` y tramitar el archivo y el PR en la etapa de entrega. **Motivo:** El mapa se actualizó en este cierre. La puerta de archivo no pasa.

## Cierre administrativo (21 de diciembre de 2026)

Requisito sincronizado sin cambios.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
