## Context

- El diccionario ([10-data-model](../../../../docs/residencia/10-data-model.md)) y los criterios ([11-acceptance-criteria](../../../../docs/residencia/11-acceptance-criteria.md)) están aprobados (#32, #36).
- El spike del ADR-001 tiene el protocolo v1, el Worker con D1 y KV y el cliente Expo SDK 57, probados con 72 pruebas del servidor y 37 del cliente, y validados en el Galaxy S21.
- Quedan cinco semanas; este bloque tiene una (D-043).

## Goals / Non-Goals

**Goals:**
- Un producto que abra en web y en Android con el catálogo funcionando, cifrado y sincronizado.
- Reutilizar el código probado del spike.
- Pruebas automatizadas de los criterios CA-CAT-01 a CA-CAT-07 en el CI.

**Non-Goals:**
- Cotizador, pedidos, nota, despliegue, cuentas de MACA y datos reales.

## Decisions

### 1. Estructura

| Carpeta | Contenido | Pruebas |
|---|---|---|
| `product/shared` | Protocolo v1 y dominio en TypeScript puro, sin dependencias de ejecución | Vitest en Node |
| `product/server` | Worker con D1 y KV | Vitest en `workerd` |
| `product/app` | App Expo SDK 57 con navegación propia | Vitest en Node para almacén, catálogo y formato |

`app` y `server` importan `shared` por ruta relativa, como el spike, y Metro lo observa con `watchFolders`. Se evitan los workspaces de npm, que Metro maneja mal.

### 2. Portar, no reescribir

Se copian el protocolo, el servidor y los adaptadores de almacén, vínculo, bloqueo y transporte del spike. Las diferencias son las de la sección 8 del modelo. De la pantalla de diagnóstico del spike solo pasa el botón «Probar el almacenamiento» de Dispositivo, que corre la suite de contrato en el teléfono durante la prueba manual.

### 3. Validación del diccionario

`shared/src/domain/dictionary.ts` describe cada entidad (campos, tipos, obligatoriedad, inmutables y límites). El Worker y la app usan la misma función, `validateRecord(entity, fields)`, así que las dos reglas no pueden divergir.

### 4. Navegación y pantallas

Navegación propia con estado, sin Expo Router: cuatro pestañas (Materiales, Modelos, Ajustes y Dispositivo) y una vista de edición dentro de cada una. Con este alcance un router agrega una dependencia, rutas de archivo y una carpeta `app/` reservada sin resolver nada que el estado no resuelva. Antes de las pestañas van las compuertas: otra pestaña abierta en web, frase de acceso en web y bloqueo del sistema en el teléfono. Las pantallas usan componentes de React Native que funcionan igual en web, con nombres accesibles, estados `aria-*` y tamaños táctiles de 44 px. Si un bloque posterior necesita enlaces profundos, se evalúa Expo Router en ese change.

### 4.1 Cifrado y bloqueo

- **Android:** SQLCipher con llave aleatoria de 256 bits en SecureStore; PIN o biometría al abrir y después de cinco minutos fuera de la app.
- **Web:** IndexedDB con AES-GCM y una llave derivada de la frase de acceso con PBKDF2 (600 000 iteraciones). La frase se crea al primer uso (10 caracteres o más, con letras) y se pide al abrir y después de cinco minutos sin uso; la llave solo vive en memoria. Olvidar la frase borra la copia del navegador y obliga a vincular otra vez.
- **Autoría:** el vínculo guarda el `uid` de la cuenta y cada registro nuevo lo lleva en `createdBy`; en modo local sin vincular el autor es `local` y esos datos se borran al vincular.

### 4.2 Dependencias

Se conservan las versiones exactas del spike. Se quita `expo-notifications`, que no se usa hasta el bloque de recordatorios, y se agrega `react-native-safe-area-context` 5.7.0, la versión que pide el SDK 57, porque el `SafeAreaView` de React Native solo actúa en iOS y Android usa pantalla completa. Vitest sube a 4.1.12 para cerrar un aviso de seguridad que solo afecta el entorno de pruebas.

### 5. Importación

La lógica vive en `shared/src/domain/catalog-import.ts` y la usa una pantalla de la app (Materiales → Importar lista), no un script de consola: así la carga real (#43) se hace en un dispositivo vinculado con las mismas reglas, el mismo autor y la misma sincronización que una captura a mano, sin credenciales de servidor. Acepta el texto de un CSV o las celdas copiadas de una hoja de cálculo (tabuladores), con los encabezados `nombre`, `tipo`, `unidad`, `precio_paquete`, `unidades_por_paquete`, `aplica_factor`, `sinonimos`, `precio_temporada` y `nota`. Cada fila termina como material o en el reporte con su número de línea; los nombres repetidos se importan y se reportan, igual que el aviso de la captura a mano. Las pruebas usan solo un archivo ficticio; el archivo real se usa en el bloque del despliegue.

## Risks / Trade-offs

- **[Las versiones de Expo SDK 57 cambiaron]** → `npx expo install` con versiones exactas y revisión de la auditoría (debt-822796e64295).
- **[La evidencia de cuatro perfiles alarga el cierre]** → Pruebas automatizadas desde el inicio y una sola sesión de pruebas manuales en el S21.
- **[El S21 y el entorno de prueba llegan en el bloque siguiente]** → La prueba manual con dos dispositivos reales necesita una cuenta de Firebase y el Worker desplegado, que llegan con el entorno de prueba del bloque del cotizador (D-043). Este change cubre la sincronización entre dos dispositivos con las pruebas del Worker en `workerd` y la web con una prueba manual en el navegador; la prueba en el S21 pasa al change del cotizador.

## Migration Plan

No hay datos ni despliegue. La migración `0003_seed_setting.sql` de D1 siembra `setting/global`. Rollback: revertir el PR.

## Open Questions

- Ninguna que bloquee.
