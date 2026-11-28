# Brownfield baseline — Cotizador

## 1. Estado actual

- **Dominio** (`product/shared`):
  - el motor de precios calcula el costo y las referencias con aritmética exacta, y revisa el precio final con `checkFinalPrice`; coincide al centavo con cinco casos (E-012, E-013);
  - el diccionario valida `setting`, `material` y `model`;
  - `quote` y `client` pasan con la validación suelta del spike;
  - pruebas: shared 47/47.
- **Servidor** (`product/server`):
  - `quote` es una entidad con revisión protegida y la fusión de clientes ya existe;
  - no valida estados, congelamiento ni totales de una cotización;
  - las pruebas y el simulador crean cotizaciones con `{ totalCents }` y teléfonos en varios formatos;
  - pruebas: server 88/88.
- **App** (`product/app`):
  - sistema de diseño B, catálogo con fotos y receta con − y + (#110, E-014);
  - las tres formas de cotizar dicen «Muy pronto», y solo hay tres pestañas: Cotizar, Catálogo y Más;
  - la respuesta al presionar usa el `Animated` del núcleo con `useNativeDriver`;
  - la curva de salida del tema es ease-in;
  - pruebas: app 97/97.
- **Web:**
  - `public/index.html` tiene `theme-color` `#7a3b5e`, que no es de la marca;
  - no tiene `viewport-fit` ni `dvh`;
  - la búsqueda es de 15 px y en iPhone hace zoom.
- **Entorno:**
  - no hay entorno desplegado del producto;
  - `eas.json` solo tiene el perfil de desarrollo;
  - TalkBack, la prueba de pasillo, los dos dispositivos, la alineación de 16 KB y la suite de contrato en el teléfono quedaron para este bloque (E-012, E-014).
- **Datos:** el modelo de datos define `quote` y `client`, pero no tiene vigencia ni «vencida», que sí prometen #50 y el registro de promesas.

## 2. Superficie tocada

- **Shared:**
  - `domain/quote.ts`, nuevo;
  - `domain/dictionary.ts`: `quote`, `client` y `setting.quoteValidDays`;
  - pruebas.
- **Servidor:** `src/sync.ts` (transiciones, congelamiento y consistencia), las pruebas y el simulador.
- **App:**
  - `src/quote/`: repositorio y texto compartido;
  - `src/platform/`: compartir y hápticos;
  - pantallas de cotización, «Lista para enviar», «Cotizaciones» y «Clientes»;
  - cambios en `HomeScreen`, `RamoScreen`, `InsumoScreen`, `SettingsScreen`, `MoreScreen`, `kit.tsx`, `theme.ts`, `labels.ts`, `Root.tsx` y `useSession.ts`;
  - `public/index.html`, `package.json` y `eas.json`.
- **Documentación:**
  - D-047;
  - las deltas de `10-data-model.md`;
  - E-015;
  - el plan de experiencia, el backlog, la historia, los índices, las seis guías y la guía 02.
- **Externo:**
  - el issue del change y su item del Project;
  - comentarios en #45 a #54, #91 y #92;
  - el Worker, D1, KV y Firebase de prueba en las cuentas de Ignacio;
  - el build de EAS.

## 3. Comportamiento objetivo

- La florista cotiza un ramo en dos toques, decide el precio final y lo comparte en dos más, sin que salga nada interno.
- Una cotización enviada no cambia en el teléfono ni en el servidor. «Vencida» se ve sin escribirse.
- El historial y la ficha de cliente muestran el estado de cada cotización.
- La sesión corre en el entorno de prueba y en el S21, con un catálogo ficticio.

## 4. Fuera de alcance

- Por presupuesto, ramo especial, imagen de referencia, ajustes especiales y varias opciones en un mensaje (#48, #49 y #92).
- Pedidos, folio, comprobante y venta de mostrador.
- Fusión, borrado y anonimización de clientes (#91, en parte, y #97).
- Excluir ramos del recálculo de precios (#46, en parte).
- Expo Router, gestos propios, las cuentas de MACA y datos reales.
