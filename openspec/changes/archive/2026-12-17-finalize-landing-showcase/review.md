# Revisión de la landing

- Ignacio eligió cabecera A con la pestaña ampliada y engrane libre. Reproductor centrado y glifos sin aclaración visible. El texto alterno identifica los controles. Se conserva el foco al cerrar Ajustes.
- Guía A mantiene el recorrido completo. La variante B junta el enlace a Maps con la escena de entrega. Escritorio anima un método por vez. Móvil anima filas separadas para métodos y turnos. Se conservaron los textos aprobados de la florería.
- Redes inicia con seis de nueve publicaciones y amplía en el mismo flujo. El foco pasa a la publicación nueva al usar teclado. El Blog sigue abajo.
- Berenice conserva la reconstrucción aprobada. Se probó el respaldo al simular un 404 de la miniatura. El paquete tiene 22 pares de fotos y 22 pares de GLB. Todas las variantes móviles son menores. Por peso total, fotos 35 % y GLB 64 % de escritorio.
- Se excluyeron el selector de prototipos, los borradores de seguimiento y ejemplos del Blog, estilos sin consumidor y GLB fuera del catálogo. El verificador de paquete validó recursos, CSP, SEO y copia sin JavaScript. El seguimiento del pedido público abre WhatsApp con una solicitud de folio.
- DeepSeek V4.1 Flash revisó en contexto independiente los fragmentos de volumen, salto lunar, pagos, ampliación y carga. En el cierre no encontró Blockers ni Majors verificables. Su observación inicial sobre el silencio quedó resuelta al confirmar la separación entre pausar (reproductor) y silenciar (glifo de la barra).
- La publicación usa la cuenta Pages existente, sin compra ni permiso nuevo. Se comprobó el despliegue anterior por su enlace inmutable y se mantuvo listo como retorno. En la vista previa se comprobó audio con una respuesta 206 y `Content-Range`.

[Issue y selección](https://github.com/IgnacioBarEsp/maca-cotizador/issues/430) · [Vista previa](https://4ddb1c3d.maca-floreria.pages.dev/) · [Retorno comprobado](https://56da06ca.maca-floreria.pages.dev/)

Cloudflare Pages publicó el paquete como [09b14128](https://09b14128.maca-floreria.pages.dev/). Las verificaciones de navegación se ejecutaron sobre el paquete idéntico de vista previa. La carga directa reaprovechó los 268 archivos de ese paquete.

| Revisión visual | Evidencia |
| --- | --- |
| Elegido por Ignacio | L-06, cabecera fija A, engrane libre y métodos en filas para móvil. |
| Huecos y proximidad | Volumen, porcentaje e icono comparten su fila. El reproductor usa un eje central y los turnos no se superponen. |
| Alcance de los patrones | El botón de Redes amplía en contexto. Los controles de volumen pertenecen al panel. |
| Símbolo | Nota de música y altavoz nombran canales distintos. Pausar y cambiar pista ocurren en el reproductor. |
| Familia visual | Se conservan tipos, divisores, medidas de controles y colores de los ambientes de la landing. |

Pruebas con Edge a 360 × 800 y 1440 px de ancho sobre la vista previa final.

- El modal abre la foto y el GLB de Berenice en móvil.
- En escritorio los métodos se ven uno por vez; en móvil aparecen por renglón, igual que los dos turnos.
- Redes amplía de seis a nueve publicaciones y conserva el foco al usar teclado.
- En la pulsación sostenida sobre la luna, el salto y la señal táctil empiezan juntos en la emulación móvil.

## Ajuste elegido por Ignacio tras la primera publicación

| Revisión visual | Evidencia |
| --- | --- |
| Elegido por Ignacio | Cinta de lado a lado, pausa centrada debajo, velo original con flecha al engrane y costados de Día y Noche en una pasada. |
| Huecos y proximidad | La pausa mide 48 px y no quita ancho a las frases. La flecha apunta al centro del engrane. |
| Alcance de los patrones | El mazo cede el gesto horizontal al navegador en pantalla táctil. Las flechas y el teclado conservan su acción. |
| Símbolo | Pausa y reanudación cambian de glifo y nombre accesible. El aviso tiene una acción de música y otra para cerrar. |
| Familia visual | El velo recupera el difuminado, la frase centrada y los colores originales de cada ambiente. La cinta conserva sus dos renglones. |

DeepSeek Flash revisó el fallo táctil de forma independiente. Señaló la competencia entre `touch-action: pan-y`, el arrastre por JavaScript y las métricas cacheadas. El mazo táctil usa desplazamiento nativo y las flechas leen los destinos actuales. Se comprobó en Chromium con gesto táctil y en WebKit con flechas, ambos con perfil de iPhone 13.

[Comprobaciones](../../../../docs/residencia/evidence/E-086-landing-l06.md) · [8b1fa2cc](https://8b1fa2cc.maca-floreria.pages.dev/) · [2b44729b](https://2b44729b.maca-floreria.pages.dev/)

El velo final cierra por tiempo aun con foco en la frase. El engrane abre mediante activación explícita. El valor inicial del volumen es 35 %. Se conservaron los valores elegidos por cada visitante.

Lyla se revisó desde las seis vistas marcadas. La corrección modifica la malla de ambos tamaños y conserva las texturas originales. DeepSeek Flash verificó de forma independiente las tres rutas versionadas y la selección móvil. Los modelos se incluyeron en el paquete de Pages, que contiene los recursos locales excluidos de Git.

[Publicación final](https://63465a3e.maca-floreria.pages.dev/)
