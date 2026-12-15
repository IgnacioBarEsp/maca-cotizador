## Why

El equipo externo de diseño (Fable de líder y juez, con Astra y Gemini) encontró que conviven 6 pesos de botón, 2 estilos de campo, 4 formas de confirmar y 2 velos. Su plan pone el sistema base en el lote 2. Por decisión de Ignacio, la especificación de Fable manda sobre 08 y las costumbres de la casa; las diferencias quedan en la galería 11 (P-45).

Issue: [#400](https://github.com/IgnacioBarEsp/maca-cotizador/issues/400). Fuentes: `ESTANDAR-EQUIPO.md` (E1 a E14, sección 4) y `VEREDICTO-PROTOTIPOS.md` (sección 5), fuera del repositorio.

## What Changes

- `src/ui/system/tokens.ts`: color de Día y Noche, tipografía, radios, espacios, alturas y movimiento de la sección 6 del veredicto reescrito. Las familias son las que la app ya carga: Libre Caslon Text (solo 400, 400 itálica y 700; no tiene 600) y Plus Jakarta Sans (400 a 700, cargadas).
- `SystemProvider.tsx` y `motion.ts`: tema que sigue al sistema o se fija, «Reducir movimiento» de la casa (`useReducedMotion` de `kit.tsx`), resorte 20/220 en el teléfono, curva de 260 ms en la web y fundido de 120 ms reducido.
- Componentes: `SystemButton` (primario, secundario, terciario, destructivo, deshabilitado con causa, «Registrando…»), `ActionFooter`, `SystemField`, `SystemSearch`, `SystemSheet` y `SheetPanel`, `ConfirmSheet`, `UndoToast` con `ToastProvider`, `EmptyState`, `SkeletonRows`, `StatusPill`, `MoneyLabel`, `StatusRow` (fila «Estado · En camino» en lugar del riel), `Bow`, `SaveIndicator` (la lista cerrada de Fable: seis familias de textos), `AgendaRow`, `SearchCreateRow`, `NavBar`, `IconButton`, `Fab`, `Chip`, `ActionChip`, `Segmented`, `ListRow`, `Stepper` y `AmountField`. Cada uno con su prueba.
- `Vitrina.tsx`, `vitrinaGate.ts` y `App.tsx`: `?vitrina` o `/vitrina` solo con `__DEV__` o `EXPO_PUBLIC_VITRINA=1`.
- `scripts/capturar-vitrina.mjs` y `docs/residencia/ux/propuestas/lote2/`: capturas en Edge y hoja de contactos.
- Dependencia nueva: `lucide-react-native` 1.91.0 (ISC; JavaScript sobre el `react-native-svg` 15 que ya está).

## Librerías

| Librería | Decisión | Por qué |
|---|---|---|
| `lucide-react-native` 1.91.0 | Instalada | Una familia de íconos (E12). Solo JavaScript; su par `react-native-svg` ^15 ya está (15.15.4). No pide recompilar el APK. |
| `@gorhom/bottom-sheet` 5.2.14 | No | Pide `react-native-gesture-handler` (nativo, no instalado) y pinta su hoja en su propio portal, fuera del candado de `sheet.tsx` (#250, `sheet.test.ts`). La hoja se hizo con Reanimated 4.5.1 sobre el `Modal` de la casa. |
| `sonner-native` 0.28.0 | No | Pide gesture-handler y `react-native-screens`, ambos nativos. El aviso se hizo con Reanimated. |

## Non-goals

- Migrar pantallas existentes; eso empieza en el lote 3 (el lote 1 sigue en `OrderDetail`, `saveStatus` y el formato de importes).
- Quitar `ConfirmWindow` de sus usos: `ConfirmSheet` la reemplaza cuando se migre cada pantalla.
- Selector «Sistema · Día · Noche» en Ajustes.

## Capabilities

### Modified Capabilities

- `product-experience`: un sistema base con tokens de Día y Noche y una vitrina de componentes solo en desarrollo y QA.

## Impact

Ninguna pantalla importa `src/ui/system/` fuera de la vitrina. En producción `__DEV__` y `EXPO_PUBLIC_VITRINA` son falsos al compilar y la vitrina no entra al paquete. Rollback: revertir el PR.
