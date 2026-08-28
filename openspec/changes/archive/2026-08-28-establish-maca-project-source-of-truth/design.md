## Context

La residencia inicia desde un repositorio sin producto implementado, un deck final ya presentado y fuentes de operación privadas. El usuario autorizó la preparación local y la conciliación del Project existente, pero también pidió que Expo/React Native se evalúe durante discovery, no que se imponga ahora. El cambio se limita a gobierno de producto y evidencia.

## Goals / Non-Goals

### Goals

- Hacer que una persona o IA encuentre el alcance vigente en dos saltos o menos desde el README.
- Establecer una lectura única de promesas, decisiones y límites, respetando el deck y las decisiones posteriores.
- Conservar las 500 horas oficiales sin doble conteo y permitir registrar horas reales honestas.
- Convertir cada cambio SDD posterior en evidencia reutilizable para el reporte final.
- Mantener fuentes privadas fuera de Git.

### Non-Goals

- Elegir o instalar la arquitectura universal, Expo, React Native, proveedor, base de datos, autenticación o sincronización.
- Importar recetas, fotos, contactos, precios o fórmulas completas.
- Implementar catálogo, cotizador, pedidos, cuentas, pagos o página pública.
- Cambiar el título administrativo aprobado de la residencia.

## Design Decisions

### DD-1: Markdown versionado como expediente primario

La documentación de `docs/residencia/` será el expediente legible y versionado. El Word final se generará a partir de este expediente revisado por hitos; no se mantiene un Word independiente por cada issue. Esta alternativa evita duplicación y permite vincular directamente issues, cambios, pruebas y PRs.

### DD-2: Una clasificación de alcance simple

Todo lo interno del deck se declara promesa real. La única condición explícita es la página pública. Esto sustituye las etiquetas históricas ambiguas y permite identificar claramente qué no puede posponerse para abrir espacio a la parte pública.

### DD-3: Datos privados como fuentes externas referenciadas

El repositorio registra que existen 22 fichas de recetas y libros de cálculo, pero no su contenido. La evidencia describe la clase de fuente y la autorización sin incluir valores o datos personales. Para pruebas se utilizarán datos sintéticos o autorizados.

### DD-4: Horas solo en tareas hoja

Las épicas conservan su función de agrupación con estimación cero. Las tareas hoja suman 500 horas oficiales; el issue de preparación de gobierno es cero oficial. El registro de horas reales se mantiene como evidencia sin reescribir la estimación aprobada.

### DD-5: Conciliar, no destruir, el Project histórico

Se conservan issues con resultado útil, se cierran o archivan los sustituidos y se reescriben los que representen el alcance vigente. Antes de una mutación se guarda en el cambio la regla y después se verifica el resultado remoto. No se crean issues masivos ni un Project nuevo.

## Alternatives Considered

| Alternativa | Decisión |
|---|---|
| Mantener README e issues como única documentación | Rechazada: no resuelve contradicciones ni provee narrativa revisable para el reporte. |
| Crear un Word cada vez que termina una tarea | Rechazada: duplica fuentes, cuesta revisar y no garantiza trazabilidad. |
| Copiar el material de MACA al repositorio | Rechazada: expone recetas, costos y datos que no se requieren para el código. |
| Elegir Expo/React Native en este cambio | Rechazada por ahora: falta decisión con conectividad, datos, costos, licencias, autenticación y recuperación. |
| Borrar el backlog y empezar otro | Rechazada: perdería trazabilidad histórica; se depura y normaliza en su lugar. |

## Risks / Trade-offs

- Documentar promesas antes de validar todas las fórmulas podría ocultar dudas operativas. Mitigación: las decisiones pendientes están explícitas y no se inventan reglas de cálculo.
- Una depuración remota mal aplicada puede perder contexto. Mitigación: conservar issues útiles, usar estados de cierre/archivo y verificar el Project después de cada lote.
- El historial previo usa etiquetas como “futuro”. Mitigación: se preserva como historia y la fuente de verdad explica su sustitución.
- Markdown exige disciplina. Mitigación: el gate SDD exige que cada cambio deje una evidencia breve antes de archive.

## Compatibility, Migration and Rollback

No hay migración de datos de producto ni API. Las modificaciones locales se revierten con Git si se detecta una contradicción. Los cambios remotos se hacen de manera reversible: restaurar texto o estado del issue y devolver estimaciones/estado de Project a su valor registrado si la verificación falla. Los archivos originales nunca se mueven ni se eliminan.

## Evidence Plan

- Validación estricta de OpenSpec.
- Enlaces y findability del perfil de documentación.
- `project-os:check`, doctor y segunda ejecución sin drift.
- Inventario antes/después del Project: conteo por estado, horas de épicas y total de tareas hoja.
- Revisión adversarial de contradicciones, privacidad, conteo de horas y selección técnica prematura.
