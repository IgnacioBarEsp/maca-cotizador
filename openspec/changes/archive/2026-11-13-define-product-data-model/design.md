## Context

- **El issue:** #32 pide el modelo y diccionario de datos; #36, los criterios de aceptación por módulo. Los dos son de diseño y van juntos para ahorrar un ciclo completo (D-043).
- **Lo que ya existe:**
  - el protocolo v1 del spike (72 pruebas) guarda registros genéricos y define tres clases de sincronización: fusión por campo, protegida por revisión y solo anexión;
  - los requisitos, las 18 historias de usuario y las decisiones D-012 a D-030 describen los datos sin un diccionario;
  - E-007 documenta la semántica de precios (H2), la hoja (H3), las recetas (H4), los datos por pedido (H5) y las políticas publicadas (H6).
- **Restricciones:** cinco semanas para la entrega; sin datos de MACA en ejemplos; sin cambiar el ADR-001 ni las reglas de D-035.

**Contextos acotados:**

| Contexto | Dueño | Invariantes | Contrato |
|---|---|---|---|
| Catálogo (materiales y modelos) | Las dos usuarias | Precio unitario = paquete ÷ unidades; una receta tiene al menos una línea | Lo leen el cotizador y el resumen de materiales |
| Cotización | La usuaria que cotiza | Snapshot de precios; congelada al enviarse; precio final humano | Al aceptarse da como máximo un pedido |
| Pedido y pagos | Las dos usuarias | Folio único; saldo derivado; pagos solo por anexión | Lo leen agenda, avisos, comprobante y reportes |
| Clientes | Las dos usuarias | Teléfono normalizado; fusión hacia la ficha más antigua; borrado que no revive | Historial para cotización y pedido |

## Goals / Non-Goals

**Goals:**
- Un diccionario suficiente para implementar catálogo, cotizador y pedidos sin redefinir datos.
- Criterios de aceptación medibles que cada change de producto copia a su spec.
- Un plan de cierre registrado.

**Non-Goals:**
- Código, migraciones ejecutables o dependencias.
- Cambiar las reglas de D-035 o el ADR-001. Las diferencias con el spike se listan en la sección 8 del modelo y las implementa el change de producto.

## Decisions

### 1. Registros genéricos con diccionario, no tablas por entidad

| Opción | Resultado | Decisión |
|---|---|---|
| **Tabla genérica del protocolo v1 con validación por entidad** | Reutiliza el servidor probado, la idempotencia y el simulador; un campo nuevo no exige migración | **Elegida** |
| Tablas de D1 por entidad | Consultas más ricas en el servidor, pero el servidor no consulta: solo sincroniza; exigiría reescribir el protocolo probado | Descartada |

Las consultas (agenda, resumen de materiales, reportes) se hacen en el dispositivo, que tiene todos los datos.

### 2. Recetas y líneas como JSON dentro del registro

Una receta se edita entera y la usan dos personas, así que tratarla como un solo campo (último cambio aceptado) es suficiente y evita entidades de línea con sus propios conflictos. La cotización guarda sus líneas con el precio del momento (snapshot), que es lo que D-012 pide.

### 3. Dinero y cálculo exactos

Centavos enteros y decimales exactos; redondeo al medio hacia arriba solo en el costo total y en cada referencia. Es un supuesto que confirman los cinco casos de validación (D-030) en el change del cotizador.

### 4. Retención en el modelo

Cada campo personal está marcado. El proceso de retención (#97) borra esos campos y conserva folio, fechas, montos, receta y origen, como pide D-019.

### 5. Plan de cierre (D-043)

Orden por valor, la app como prototipo, una sola sesión con MACA y gobierno proporcional. El Project ya tiene las fechas nuevas; el respaldo de las anteriores está en la carpeta privada.

## Risks / Trade-offs

- **[Falta un dato al implementar]** → El change de producto lo agrega con una delta de `product-data-model` y actualiza el diccionario.
- **[La regla de redondeo no reproduce un caso]** → Se corrige en el change del cotizador; la regla está aislada en el cálculo.
- **[Las consultas en el dispositivo se vuelven lentas]** → El volumen es de dos usuarias y decenas de pedidos por semana; si crece, la ruta de escalamiento (09) aplica.

## Migration Plan

No hay migración: es documentación. Rollback: revertir el PR.

## Open Questions

- Ninguna que bloquee. Los plazos de retención los confirma MACA en la sesión de D-043.
