# Evaluación de herramientas de diseño

- **Estado:** evaluación del 26 de noviembre de 2026. Ignacio pidió revisar las skills y librerías que compartió, quedarse con las mejores y ver cómo incorporarlas sin cambiar la filosofía de la dirección B (D-046).
- **Método:**
  1. Se leyó el repositorio o la página oficial de cada una: descripción, licencia, contenido de las skills y método de instalación.
  2. Se clasificaron contra tres usos posibles: **la app** (Expo, React Native, web PWA), **una landing o el catálogo público** (posibilidad condicionada, #74 y #75) y **la tesis o la presentación**.
  3. Solo se instaló lo que es puro conocimiento (Markdown) y aplica ya.
- **Se formaliza** con la decisión D-047 en el change del cotizador, que es donde se aplica.

## Veredicto

| Herramienta | Qué es | Licencia | Veredicto | Uso |
|---|---|---|---|---|
| **Emil Kowalski: `animate-expo`, `emil-design-eng`, `mobile-native` y `review-animations`** | Skills de diseño e ingeniería de animación; una es específica para Expo y React Native | MIT | **Adoptar ya.** Instaladas como skills de usuario el 26 de noviembre | Cotizador y lo que sigue: Reanimated en el hilo de UI, hápticos al presionar, sin animación en lo frecuente y prueba en el dispositivo más lento (S21); arreglos para que la web se sienta nativa en el teléfono |
| **Impeccable** (Paul Bakaus) | Vocabulario de diseño con 24 comandos (`critique`, `audit`, `polish`, `harden`, `clarify`) y un detector de 62 patrones de «AI slop» | Apache-2.0 | **Adoptar su método en la revisión**, sin instalar en el repositorio: escribe `PRODUCT.md`, *hooks* y un modo en vivo que modifica el código | La revisión con mirada de florista usa sus criterios: jerarquía, copy claro, casos límite y accesibilidad. Su ejemplo «sin Impeccable» (crema, serifa fina, botones píldora e ilustraciones planas en tarjetas) es una advertencia útil: la marca de MACA justifica crema y serifa, pero las ilustraciones solo sustituyen fotos que faltan, y las píldoras se limitan al botón flotante |
| **Hallmark** (Together AI) | Skill anti «AI slop» para páginas web: 50 temas, *linter* en navegador real y revisor con contexto nuevo | MIT | **Para la landing o el catálogo público**, no para la app | Si se hace la página pública, se construye con Hallmark en modo personalizado sobre la dirección B. Lección que aplica ya: evitar una etiqueta pequeña encima de cada título y las etiquetas en mayúsculas con espaciado en exceso |
| **Modern Web Guidance** (Chrome, Edge, Firefox y MDN) | Guías actualizadas de la plataforma web para agentes | Apache-2.0 | **Para la parte web** | Revisión del service worker, la PWA y el almacenamiento; base para la landing |
| **MengTo/Skills** | Más de 100 skills: 3D, Three.js, GSAP, efectos web, juegos e ilustración | MIT | **Inspiración**, no se instala | Algunas de ilustración servirían para la landing; nada aplica a la app |
| **Stageshow** (Benji Taylor) | Maquetas de interfaz y *bento grids* para mostrar un producto | Se revisa antes de usar | **Para la tesis y la presentación** | Figuras de la app en el capítulo de resultados o en la defensa |
| **Open Design** (nexu-io) | Estudio de diseño local que envuelve agentes de código | Apache-2.0 | **No por ahora** | Duplica el flujo que ya tenemos (Claude Code con el sistema de diseño en el código); costaría tiempo de instalación sin ganancia clara antes de la entrega |
| **Solid Glass** | Sistema de diseño web (shadcn/ui, Tailwind) con material de vidrio | MIT | **Descartar** | Contradice la dirección B y la regla anti «AI slop» (sin vidrio esmerilado); además es para React web con shadcn, no para React Native |
| **Hainrixz: `motion-architect`, `video-editor-architect` y `creative-architect`** | Agentes de motion graphics, edición de reels e imagen o video con IA (Remotion; proveedores de pago) | MIT | **Opcional para MACA**, fuera del alcance del sistema | Videos de marca o reels para su Instagram, o un video de demostración para la defensa. `creative-architect` usa proveedores de pago: requeriría aprobación de costos |
| **HorizonX, Arc UI, uberdesigner y Bencho** | Galerías y librerías de componentes web con efectos (oscuro, brillo, degradados) | No se leyó; se revisa antes de copiar algo | **Solo inspiración** | Son componentes de React web o plantillas; ninguno corre en React Native. Su estética oscura y brillante no es la de MACA |
| **Grainient** | Generador de degradados con grano | No se leyó | **Solo para imágenes exportadas** | Un fondo exportado como imagen para la landing o la presentación, en la paleta B; no entra a la app |
| **jiro.build y header.design** | Colecciones de *heroes* y encabezados de landing con su código o *prompt* | No se leyó | **Las más cercanas para la landing** | Estructura del encabezado de la página pública: foto real del ramo, promesa en una línea y botón a WhatsApp |
| **recent.design y landdding.com** | Galerías de landings recientes | — | **Inspiración** | Referencias de orden de secciones y ritmo si se hace la página pública |
| **fontinlogo.com** | Identifica las letras de logos de marcas | — | **Útil** | Identificar la letra del logo de MACA para los títulos de la landing. Una candidata parecida y gratuita es Cinzel (OFL); se confirma comparándola con el logo antes de usarla |
| **ComfyUI local** (`C:\ComfyUI`, skill `comfyui-assets`) | Generación local de imágenes y video | Local, sin costo | **Adoptar para datos de demostración** | Fotos originales de ramos ficticios para las evidencias versionadas, la tesis y una landing, porque las fotos reales de MACA no se versionan (D-031). El catálogo real usa sus propias fotos |

## Qué cambia en el producto (se aplica en el cotizador)

1. **Animación con Reanimated** según `animate-expo`:
   - la respuesta al presionar es una transición de 120 ms en el hilo de UI;
   - las hojas y avisos usan las curvas de las tablas de la skill;
   - las pestañas nunca se deslizan;
   - con «reducir movimiento» no se anima nada.

   Reemplaza el `Animated` del núcleo que se usó en #110.
2. **Hápticos** (`expo-haptics`) en el − y +, en «Guardar» y en «Compartir», solo en Android y iPhone. Son ligeros y nunca en una acción repetida sin pausa.
3. **Web que se siente nativa** según `mobile-native`:
   - sin destello al tocar;
   - sin zoom de los campos en iPhone;
   - altura real de la pantalla;
   - sin estados *hover* pegados.
4. **Menos etiquetas decorativas:** la pequeña etiqueta dorada encima del título queda solo en las pantallas de inicio de cada flujo, no encima de cada título (Hallmark).
5. **Fotos de demostración con ComfyUI** para las capturas versionadas, en lugar de ilustraciones.

## Fuentes

- Repositorios leídos el 26 de noviembre de 2026 en GitHub:
  - `emilkowalski/skill`, `pbakaus/impeccable`, `nutlope/hallmark` y `GoogleChrome/modern-web-guidance`;
  - `MengTo/Skills`, `nexu-io/open-design`, `deeplethe/solid-glass`;
  - `Hainrixz/motion-architect`, `Hainrixz/video-editor-architect` y `Hainrixz/creative-architect`.
- Páginas: impeccable.style, emilkowal.ski/skill, el registro de ui-skills.com (Stageshow) y la guía de explainx.ai (Solid Glass).
- Sitios de las capturas que compartió Ignacio, abiertos el 26 de noviembre de 2026: HorizonX, Grainient, Arc UI, uberdesigner, Bencho, jiro.build, header.design, recent.design, landdding.com y fontinlogo.com. Todos cargaron; no se leyeron sus licencias, así que nada se copia sin revisarlas.
