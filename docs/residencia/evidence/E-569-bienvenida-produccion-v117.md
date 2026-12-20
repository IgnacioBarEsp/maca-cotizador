# E-569 · Bienvenida v1.17 en el taller

[Issue #569](https://github.com/IgnacioBarEsp/maca-cotizador/issues/569) · [E-467](E-467-medios-bienvenida.md) · [P-88](../ux/11-galeria.md).

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | P-88, los dos medios exactos de E-467. Ignacio autorizó su presencia en Bienvenida antes de iniciar sesión. |
| Huecos y ubicación | Foto y adorno aparecen en Bienvenida. Los formularios de escritorio mantienen los medios que admite P-88. El formulario móvil conserva la marca. |
| Alcance | Se adapta la exportación web D-063. Se reutilizan los formularios, el orden y el comportamiento de texto grande de P-88. |
| Símbolo | El arte es decorativo. «Iniciar sesión» identifica la acción y mantiene el foco al regresar. |
| Familia | Conserva foto, arco, sombra y temas de E-467. Al 200 % el arte se retira para conservar el flujo de acceso. |

## Verificación previa

Se verificaron las huellas exactas de la foto y del adorno antes de escribirlos. Ambas coincidieron al leer del namespace dedicado. El Worker carece de binding al namespace. El job protegido de main recupera dos claves fijas. El token se retira antes de iniciar la exportación. La revisión no encontró Blockers ni Majors. Un fallo de limpieza queda acotado al runner efímero.

La combinación de ensayos de publicación, recuperación y lector de arte pasó 130 pruebas. Incluye ruta configurada, secreto ausente, descarga fallida, base64 inválido, archivo de tamaño o huella incorrectos, taller no coincidente y retiro de credenciales antes de Expo. El candidato del laboratorio genera un paquete íntegro sin mapas de código. Si la referencia no existe, el paso anota la omisión y exporta la Bienvenida con su marca.

Edge de escritorio 1366 × 850 y WebKit móvil 360 × 800 verificaron los dos medios en claro y oscuro antes de entrar, sin solicitudes externas ni errores JavaScript. Al 200 %, con el arte fuera, Correo pasó de 16 a 32 px, los controles quedaron en al menos 48 px y el foco volvió a «Iniciar sesión». El iPhone físico sigue diferido.

El despliegue real y sus sondas quedan registrados en el issue. La reversión retira la referencia de KV del entorno protegido y publica la misma web funcional sin los dos medios. Se mantienen las garantías del escritor compatible de Pedidos. Los bytes originales quedan fuera del historial de Git y de los artefactos de Actions.

Las cuotas de KV consultadas el 20 de diciembre de 2026 contemplan dos lecturas por publicación configurada y tres namespaces existentes antes de reservar el de este cambio. El cambio no añade dependencias al producto. [Cloudflare Workers KV](https://developers.cloudflare.com/kv/platform/pricing/).
