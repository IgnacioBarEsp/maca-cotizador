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
- [ ] 2.4 Probar en un teléfono Android la desconexión interrumpida y `secure_delete` sobre SQLCipher.
- [ ] 2.5 Elegir el texto del aviso y registrarlo en la galería; sin eso `residency:state:check` da FAIL.
- [ ] 2.6 Completar la revisión adversarial de código y diseño desde un contexto limpio.
- [ ] 2.7 Ensayar el rollback y ejecutar el gate de archivo.
