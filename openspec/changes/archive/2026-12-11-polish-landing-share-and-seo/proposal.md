## Why

Quien recibe el enlace por WhatsApp ve una tarjeta casi en blanco, quien llega a una dirección anidada equivocada ve una página sin estilos y un buscador que no ejecuta JavaScript no encuentra horarios, pagos ni preguntas. Se sigue en [#259](https://github.com/IgnacioBarEsp/maca-cotizador/issues/259).

## What Changes

- Imagen opaca de 1200 × 630 para compartir, generada en el paquete con fotos y logotipo del sitio.
- 404 con rutas desde la raíz y logotipo legible; `favicon.ico` y `apple-touch-icon.png`.
- Pie con días de cierre y sin puntos sueltos.
- Lo esencial de Cómo pedir, Reseñas y Nosotras en el HTML, sin mostrarlo dos veces.
- Conteos que salen del catálogo, «Ramos» como nombre único e Instagram sin rastreo.
- Pausa de la franja de reseñas, un enlace con nombre por publicación y aviso de Instagram y Facebook.
- JSON-LD con código postal, coordenadas y pagos; sin horario hasta que MACA resuelva la contradicción.

## Capabilities

### New Capabilities

- `landing-public-discovery`: cómo se comparte, se encuentra y se lee la landing pública.

### Modified Capabilities

Ninguna.

## Impact

Superficies: ui y documentación. Archivos de `landing/`, `.gitignore` y la lista de carpetas privadas de `check-residency-state.mjs`. Publicar exige un paso más: `imagen_compartir.py`. Riesgos: CSP por hash, peso en el celular y datos contradictorios. Dependencias: ninguna abierta. Reversión: revertir el PR y republicar el paquete anterior. No incluye direcciones por ramo, dominio, rediseño ni despliegue.
