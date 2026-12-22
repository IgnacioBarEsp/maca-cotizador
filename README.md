<div align="center">

# MACA Cotizador

**Una florería, dos productos: la página donde sus clientes eligen el ramo y la app donde el taller lo cotiza, lo arma y lo entrega.**

[Ver la página](https://maca-floreria.pages.dev/) · [La página](#la-página) · [La app del taller](#la-app-del-taller) · [Cómo está hecho](#cómo-está-hecho) · [Desarrollo](docs/engineering/DESARROLLO.md)

[![Pruebas del producto](https://github.com/IgnacioBarEsp/maca-cotizador/actions/workflows/product.yml/badge.svg)](https://github.com/IgnacioBarEsp/maca-cotizador/actions/workflows/product.yml)

<img src="docs/imagenes/portada.webp" alt="La página de MACA en una computadora y, delante, dos teléfonos con la app del taller: la agenda en un tablero de corcho y la pantalla para empezar una cotización." width="100%">

</div>

## La historia

**MACA D'tallitos florales** arma ramos a mano en Zamora y Jacona, Michoacán. Sus precios vivían en hojas de cálculo y sus pedidos, en conversaciones. Cada cotización pedía buscar costos, sumar flores y volver a escribirlo todo.

Este proyecto cambia eso por dos herramientas que se ven y se sienten como la florería:

| | Para quién | Qué resuelve |
| --- | --- | --- |
| **[La página](#la-página)** | Quien quiere regalar flores | Ver los ramos, girarlos en 3D, entender cómo se pide y escribir por WhatsApp |
| **[La app del taller](#la-app-del-taller)** | Las floristas | Cotizar con su receta, apartar, cobrar, entregar y saber cómo va el negocio |

## La página

Publicada en **[maca-floreria.pages.dev](https://maca-floreria.pages.dev/)**.

### 22 ramos que se pueden girar

El catálogo muestra los ramos reales de MACA y se filtra por forma. Cada uno tiene su modelo 3D: se gira con el dedo o con el ratón, se ve desde arriba y se pide por WhatsApp con el nombre ya escrito.

<img src="docs/imagenes/landing-catalogo-3d.webp" alt="Dos ventanas de la página: el catálogo con ocho ramos y la recomendación de MACA con el ramo Lyla en 3D." width="100%">

### Cambia con la hora del día

La página abre con la luz que hay en Zamora: día con pétalos, atardecer con ramas en flor, y noche y madrugada con luna y estrellas. También se elige a mano, y el cielo recorre las horas intermedias.

<img src="docs/imagenes/landing-luces.webp" alt="La misma portada con sus cuatro luces: día, atardecer, noche y madrugada." width="100%">

### Hecha primero para el celular

<img src="docs/imagenes/landing-celular.webp" alt="Tres teléfonos con la página: el catálogo de día, la portada al atardecer y el catálogo de noche." width="100%">

**Lo que se puede hacer**

- **Elegir:** catálogo con filtros, detalle de cada ramo y vista 3D.
- **Aprender a pedir:** un recorrido ilustrado de cuatro pasos, con zonas de entrega, horarios, formas de pago y políticas.
- **Confiar:** reseñas de clientes, publicaciones de Instagram y la historia de quienes arman los ramos.
- **Pedir:** WhatsApp siempre a la mano y consulta del estado del pedido.
- **Disfrutarla:** música y sonidos de papel, listón y pétalos que se apagan cuando se quiera, y una versión tranquila para quien prefiere menos movimiento.

**Rápida de verdad.** PageSpeed de Google le dio **100 de 100** en rendimiento, accesibilidad, buenas prácticas y SEO, en celular y en computadora, el 21 de diciembre de 2026 ([medición](docs/residencia/evidence/E-650-landing-rapida.md)).

## La app del taller

Las capturas son del **diseño v1.18, el definitivo**. La app ya está publicada y pasa a este diseño por partes, así que algunas pantallas de abajo todavía no se ven igual en la versión publicada. Las clientas, los precios, las recetas y los pedidos que aparecen aquí son inventados.

### Cotizar sin hacer cuentas

Se empieza desde cero, desde un ramo del catálogo o desde lo que el cliente quiere gastar. La receta suma sola cada flor e insumo, propone el precio y deja la última palabra a la florista. Cuando el cliente dice que sí, la cotización se convierte en pedido.

<img src="docs/imagenes/app-cotizar.webp" alt="Tres pantallas: las tres formas de cotizar, la receta del ramo con su precio y el pedido por apartar con día, entrega, dedicatoria y anticipo." width="100%">

### Que ningún pedido se olvide

La agenda es un tablero de corcho: cada pedido es una nota con su foto, su hora, su avance y lo que falta por cobrar. Dentro están la entrega, los pagos y el comprobante. Cada clienta tiene su ficha y su tarjeta del **Club Florece**, que junta sellos hasta ganar un arreglo sorpresa.

<img src="docs/imagenes/app-pedidos.webp" alt="Tres pantallas: la agenda en corcho, un pedido en preparación con sus pagos y la ficha de una clienta con cinco de ocho sellos." width="100%">

En la computadora del taller, el diseño v1.18 convierte la agenda en una de pared: la semana completa, donde un pedido cambia de día al arrastrarlo ([en desarrollo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/656)).

<img src="docs/imagenes/app-agenda-escritorio.webp" alt="La agenda semanal en computadora, con notas de colores por estado y el total por cobrar de cada día." width="100%">

### El negocio, a la vista

<img src="docs/imagenes/app-negocio.webp" alt="Tres pantallas: el catálogo de ramos, las ventas de los últimos 30 días y el calendario de fechas especiales." width="100%">

**Lo que se puede hacer**

| Área | Funciones |
| --- | --- |
| **Cotizar** | Desde cero, desde un ramo o por monto; tamaños chico, mediano y grande; márgenes, descuentos y precio final a mano; tarjeta para compartir con el cliente |
| **Pedidos** | Día y horario, entrega a domicilio o en tienda, dedicatoria, anticipo, pagos, folio, comprobante y avance desde apartado hasta entregado |
| **Clientes** | Directorio, historial, contacto directo y Club Florece |
| **Catálogo** | Ramos con foto y receta, flores e insumos con su costo, y lista de compras con lo que falta |
| **Negocio** | Ventas por temporada, pagos por revisar, fechas fuertes, promociones y días sin envío |
| **Taller** | Personas y permisos, reglas de precio, avisos y papelera para recuperar lo borrado |

### También de noche

La app sigue trabajando sin internet y sincroniza al volver la conexión. Tiene tema de día y de noche, y se adapta al teléfono, la tablet y la computadora.

<img src="docs/imagenes/app-noche.webp" alt="Tres pantallas de la app en tema de noche: cotizar, agenda y catálogo." width="100%">

## Cómo está hecho

```mermaid
flowchart LR
  C([Clientes]) --> L["Página<br/>HTML, CSS y JavaScript"]
  F([Floristas]) --> A["App del taller<br/>Expo · web y Android"]
  L -->|WhatsApp| F
  A <-->|"sincroniza"| W["Cloudflare Worker"]
  W --> D[("D1 · datos<br/>KV · imágenes")]
```

- **Un solo lenguaje para la app:** TypeScript en la interfaz, el servidor y las reglas de negocio que comparten.
- **Datos cuidados:** cifrados en cada dispositivo, con respaldos y permisos por persona. Las recetas, los costos y los datos de clientes de MACA se mantienen fuera del repositorio; los ejemplos son inventados.
- **Costo mensual de cero:** la [arquitectura](docs/residencia/08-architecture-decision.md) se eligió para que la florería no pague por usarla.
- **Cada cambio con su porqué:** más de 300 cambios fusionados; los del producto pasan por especificación, pruebas y revisión.

## Explorar el repositorio

| Si quieres… | Empieza en |
| --- | --- |
| Correr el proyecto, probarlo o publicarlo | [Guía de desarrollo](docs/engineering/DESARROLLO.md) |
| Conocer la página por dentro | [landing/README.md](landing/README.md) |
| Entender el diseño de la app | [Sistema de diseño](docs/residencia/ux/08-protocolo-de-diseno.md) y [galería de variantes](docs/residencia/ux/11-galeria.md) |
| Leer la tesis | [Tesis de residencia](docs/residencia/tesis/README.md) |
| Ver decisiones, plan y evidencia | [Índice de residencia](docs/residencia/README.md) |
| Trabajar aquí con un agente de IA | [AGENTS.md](AGENTS.md), [mapa de contexto](docs/engineering/MAPA_DE_CONTEXTO.md) e [índice de ingeniería](docs/engineering/README.md) |
| Saber qué sigue | [Tablero del proyecto](https://github.com/users/IgnacioBarEsp/projects/2) |

<details>
<summary><b>Carpetas del repositorio</b></summary>

| Carpeta | Qué contiene | ¿En Git? |
| --- | --- | --- |
| [product/](product) | La app cotizadora: `app` (Expo web y Android), `server` (Worker) y `shared` | Sí |
| [landing/](landing) | La página de MACA, un sitio estático optimizado para el celular, publicado en Cloudflare Pages | El código sí; el material de MACA no ([landing/README.md](landing/README.md)) |
| [docs/](docs) | La residencia, la tesis, las decisiones, la evidencia y la ingeniería | Sí |
| [openspec/](openspec) | Los changes SDD y las especificaciones vigentes | Sí |
| [spikes/](spikes) | Los spikes del ADR-001 (#88), evidencia de [E-009](docs/residencia/evidence/E-009-production-architecture-spikes.md); no se mantienen | Sí |
| [scripts/](scripts) | Los comprobadores y ganchos del repositorio (estado de la residencia, diseño, SDD y deuda), que llaman `package.json` y la CI | Sí |
| `.project-os/`, `.project-constructor/`, `.agents/`, `.claude/`, `.codex/`, `.cursor/`, `.opencode/`, `.github/` y los espejos `AGENTS.md`, `CLAUDE.md`, `OPENCODE.md`, `opencode.json`, `.mcp.json` | Las reglas de los agentes y la CI. La fuente es `.project-os/`: `npm run project-os:sync` genera los espejos, las reglas por ruta y la skill project-os, y OpenSpec genera sus skills y comandos; nada de eso se edita a mano. Los demás flujos de `.github/workflows/` sí se editan | Sí, menos la configuración local que ignoran `.gitignore` y `.git/info/exclude` |
| `onboarding-answers.json` | Las respuestas del arranque del constructor (project-os); no se edita a mano | Sí |
| `.claude/worktrees/` | Los worktrees que abre la app de Claude, uno por sesión; se quitan al fusionar su rama | No |
| `docs/residencia/private/` | Lo privado: prototipos de diseño, revisiones, traspasos y fuentes de MACA (su índice, `LEEME.md`, también es privado) | No |

</details>

## Autor

Diseñado y desarrollado por **Ignacio Barboza Espinoza** como proyecto de residencia profesional del ITESZ, de julio a diciembre de 2026, para MACA D'tallitos florales.

La marca, los ramos y las fotografías son de MACA.
