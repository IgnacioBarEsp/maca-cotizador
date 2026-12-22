## ADDED Requirements

### Requirement: Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia

El Worker SHALL seguir validando cada registro resultante con el diccionario compartido y los permisos por rol, y SHALL añadir la guarda de compatibilidad del contrato `sizes118` para modelos: si una actualización entrante de `model` omite `sizes118` en `variants` cuando el registro vigente tenía tamaños ocultos, SHALL recuperar el contrato previo antes de validar el resultado, mapeando referencias por base e `id`, podando referencias a variantes eliminadas, reanclando el portador a la primera variante y garantizando al menos un tamaño visible sin inventar receta ni tocar `sizeName`, `multiplier` o `recipe117`. La guarda SHALL respetar el valor entrante cuando trae `sizes118` explícito (incluida la lista vacía), SHALL rechazar el registro si el resultado sigue siendo inválido y SHALL aplicar el mismo criterio a un `create` coherente. Las escrituras de `setting/global.shelf117` y del modo de descuento SHALL seguir protegidas por revisión, permiso de catálogo, autor y muestras de alias; un mismo `opId` o un reintento no SHALL duplicar el ajuste ni el movimiento, y una revisión obsoleta SHALL devolver conflicto sin modificar el registro vigente.

#### Scenario: Recuperación de bandera tras escritor legado
- **WHEN** un modelo con base y variante ocultos recibe una actualización de `variants` reconstruida por el escritor v1.17 sin `sizes118`
- **THEN** el Worker devuelve el modelo aplicado conservando las referencias ocultas válidas, la misma receta, `sizeName` y multiplicadores, sin referencias duplicadas y con al menos un tamaño visible

#### Scenario: Desocultar explícito no se revierte
- **WHEN** un escritor v1.18 envía `variants` con `sizes118` y la lista de ocultos vacía
- **THEN** el Worker acepta la lista vacía como desocultar explícito y no reaplica el contrato anterior

#### Scenario: Conteo con revisión obsoleta o sin permiso
- **WHEN** una operación de `setting.shelf117` o de modo de descuento llega con revisión anterior o por una cuenta sin permiso de catálogo
- **THEN** el Worker la rechaza con el motivo correspondiente, conserva el registro vigente y no registra movimiento de existencias

#### Scenario: Reintento, desconexión o duplicado
- **WHEN** el cliente reintenta la misma operación de catálogo, conteo o foto después de una desconexión o respuesta perdida, o envía dos veces el mismo `opId`
- **THEN** el Worker responde de forma idempotente, aplica una sola vez el efecto y conserva una sola marca, ajuste o foto sin duplicar historial

#### Scenario: Foto privada y límites
- **WHEN** una cuenta vinculada sube una foto de ramo dentro del límite o una persona sin credencial del taller intenta leerla
- **THEN** la foto se guarda una sola vez por clave en el almacén privado con el límite de 400 KB y solo las cuentas del taller pueden leerla; un reintento idéntico se acepta y un archivo vacío, de otro tipo o demasiado grande se rechaza sin tocar la foto previa

#### Scenario: Pausa de presentaciones intacta
- **WHEN** una escritura intenta cambiar la lista de presentaciones o una fila de existencia con presentación durante la pausa #615
- **THEN** el Worker la rechaza con el motivo de pausa vigente y deja intactos los registros legados, el catálogo y las existencias

### Requirement: Compatibilidad de contrato con otros frentes sin tocar Cotizar ni Apartar

El cambio SHALL exponer el contrato `sizes118` y su proyección desde el módulo compartido de dominio para que Cotizar (#647) filtre tallas ocultas en la selección nueva y Apartar/pedidos (#648) sigan leyendo las tallas y recetas históricas, sin modificar en este change las vistas ni las rutas de Cotizar o Apartar de otros worktrees. Las pruebas de contrato SHALL cubrir lectura y escritura entre ambos lados y SHALL fallar si se introduce un segundo contrato de ocultación, un campo raíz nuevo en `model`, una referencia por etiqueta o una colisión de alias base/variante.

#### Scenario: Integración con Cotizar #647
- **WHEN** el lector de Cotizar consume la proyección compartida de un ramo con base o variante oculta
- **THEN** la selección nueva excluye las tallas ocultas, la lectura de una cotización previa sigue encontrando su talla por identidad y el mismo contrato sirve a Administrar ramos sin flags duplicados

#### Scenario: Guarda de compatibilidad de contrato
- **WHEN** una prueba o revisión detecta un campo raíz nuevo en `model`, una lista paralela de ocultos o una clave de identidad por etiqueta
- **THEN** la prueba de contrato falla antes de integrar y no se cambia el esquema ni las vistas de otros worktrees
