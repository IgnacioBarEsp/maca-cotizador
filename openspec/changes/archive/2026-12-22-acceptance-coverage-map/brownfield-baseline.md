# Línea base

- La base `d5608366` tiene 20 specs activas. `origin/main` avanzó a `0b0fb94d` durante la tarea. La comparación de ambos SHA deja intactas las specs, los expedientes, la [guía de 62 criterios por módulo](../../../../docs/residencia/11-acceptance-criteria.md) y los títulos citados.
- `d5029338` aportó el índice por módulo y el comprobador de citas; `15272162` aportó el directorio de OpenSpec. Se conservaron los cambios posteriores de `main` en el CI y el índice de expedientes. E-042 ya pertenece a la revisión de diseño de #211. La retención de #97 ya tiene pruebas y evidencias posteriores al WIP.
- GitHub falló por proxy y el gate de propuesta dio `spawnSync gh EPERM`. Se siguió la instrucción de la tarea de trabajar con los WIP. El índice de Git rechazó el `cherry-pick -n`; se aplicaron parches equivalentes sin tocar el registro generado del constructor ni crear commits.
