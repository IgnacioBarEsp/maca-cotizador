# E-607 · Contrato aditivo de presentaciones

20 de diciembre de 2026 · [#607](https://github.com/IgnacioBarEsp/maca-cotizador/issues/607) · [Elección A de #606](E-606-eleccion-presentaciones-web.md)

- Unidad propia opcional, `icon` y `color` opcionales y mapeo del repositorio y catálogo conectado. DeepSeek V4.1 Flash 1214 por OpenCode Go implementó código y tests. La lista local y el catálogo oficial del proveedor confirmaron el identificador.
- PASS · TypeScript de dominio, app y servidor. Dominio compartido 643 pruebas. App focalizada 64. Worker 26 en salud, sincronización y respaldo. Workerd emitió el aviso de solicitud cancelada durante la suite local y la corrida terminó con 26 aprobadas.
- Ida con datos sintéticos: nuevo formato acepta unidad propia, rechaza unidades que no existen y preserva decoración y precio. Cargar formato anterior lee decoración como null. Editar solo el costo de un insumo anterior emite el precio cambiado sin los campos nuevos. Las recetas de la compra base y las presentaciones sin unidad conservan su unidad original.
- Reversión ensayada como compatibilidad de datos anteriores. No se materializa ninguna conversión de stock o catálogo en este corte. El suite de respaldo ejecuta la recuperación de una copia sintética. Mantener escritores nuevos apagados al publicar cualquier lector anterior. La activación coordinada queda en #606.
- Revisión independiente con cero Blockers y Majors abiertos en este corte. Un cliente anterior puede rechazar el catálogo si recibe decoración o aceptar una unidad anidada usando la unidad anterior. Puerta de compatibilidad obligatoria antes de habilitar. No cambiar la unidad de una presentación en uso como si fuera un ajuste de precio. Enviadas y apartadas conservan snapshots.
- Las guías canónicas conservan su alcance. El requisito funcional se añade al catálogo y el boceto de la variante elegida queda en E-606. Constructor, sincronía repetida, compatibilidad de harness, 45 pruebas de residencia y doctor JSON verificados.
- Flujo de adopción y validación de iPhone y PC pendientes dentro de #606. No se escribió en producción ni se copiaron datos reales.
