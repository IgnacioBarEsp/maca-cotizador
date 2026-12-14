# Tareas de clean-personal-data-on-device (#222)

## 1. Implementación

- [x] 1.1 Inventariar los datos personales del dispositivo y registrar la línea base con pruebas que fallan en `715a1b0`.
- [x] 1.2 Limpiar rechazos, conflictos, «recuperados» e imágenes en la misma transacción del registro, en los tres almacenes.
- [x] 1.3 Conservar lo pendiente, la cola de fotos, el catálogo y los pagos sin guardar.
- [x] 1.4 Dejar de retener y de pedir que se repita un cambio rechazado como `anonymized`.
- [x] 1.5 Terminar al abrir una desconexión interrumpida y separar por sesión las fotos en memoria.

## 2. Evidencia

- [x] 2.1 Ejecutar Vitest y TypeScript en App, Worker y Shared, con fallo a mitad de la escritura en los almacenes.
- [x] 2.2 Recorrer en Edge la retención, la desconexión y «Olvidé mi clave» con la sesión real y un servidor simulado.
- [x] 2.3 Ejecutar OpenSpec estricto.
- [x] 2.4 La prueba en un teléfono Android de la desconexión interrumpida y `secure_delete` sobre SQLCipher pasa al lote del S21 ([#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254)): necesita el teléfono físico. Aquí queda cubierta por las pruebas de la base y de la cola; el resultado en el teléfono no se da por bueno hasta ese lote.
- [x] 2.5 Registrar en la galería, al fusionar, la fila P-10 del aviso (variante A, elegida por delegación); sin eso `residency:state:check` da FAIL.
- [x] 2.6 Completar la revisión adversarial en contexto limpio: 0 Blocker, 2 Major, 9 Minor y 2 Question. Corregir M1 con una prueba que falla antes; M2 pasa a #262.
- [x] 2.7 Ensayar el rollback y ejecutar el gate de archivo. Hecho en la PC el 13 de diciembre (E-058, «Cierre en la PC»).
- [x] 2.8 Segunda revisión adversarial (`informe-222-segunda-revision.md`): corregir H1 (el conflicto `order_exists` conservaba destinataria, teléfono y dirección de la venta perdedora) y H2 (un pedido rechazado que el servidor nunca guardó conservaba sus datos y su foto sin plazo), con las pruebas de esa revisión que fallaban. Rama apilada sobre #268 (`nube/222-h1h2-sobre-268`); H3 lo resuelve #268.
- [x] 2.9 Tercera revisión (`revision-nube-222-h1h2.md`): una lápida no es un plazo vencido; la captura sigue solo a registros anonimizados (A1, A2, A4), toma su `anonymizedAt` para seguir en «Pedidos por revisar» (A3) y la foto de la venta perdedora tiene prueba propia. Pregunta abierta para el orquestador: si el ganador ya llega anonimizado en el mismo push, la venta recién capturada pierde sus datos al momento (Q1).
- [x] 2.10 Preparar el archivo (nube, 13 de diciembre de 2026, sobre `c26d01a`): llenar `readiness.json` con E-058 y las revisiones; lo no hecho queda `pending` con «SKIP:» y su razón (320 px al 200 %, reversa, lector de pantalla); `data-owner-approval` pendiente con D-039; regla de #268 en el rollback. Shared `tsc` y 150 pruebas; server `tsc`, 200 pruebas y 7 de `node --test`; app `tsc`, 836 pruebas y 15 de `node --test`; `openspec:validate`, `residency:state:check` y `project-os:check` en verde.
