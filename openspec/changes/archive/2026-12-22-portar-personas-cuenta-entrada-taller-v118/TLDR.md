# TL;DR: Portar Personas, Cuenta, Entrada y Ayuda al taller v1.18

## Intención
Portar la fase 6 (F22–F24) de [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) según el issue [#654](https://github.com/IgnacioBarEsp/maca-cotizador/issues/654): Personas del taller como tablero de administración con solicitudes y permisos reales, Mi cuenta como gafete editable con vuelta al origen, y Bienvenida, entrada, alta, recuperación, invitada, PIN local y Ayuda con diez temas y diagnóstico. El HTML final v1.18 (P-134) manda sobre la UI y el comportamiento web; no se abren variantes nuevas de diseño.

## Límite
Solo propuesta SDD. La implementación reutiliza los módulos, permisos, sesión, almacenamiento y contratos existentes; no crea servidores, endpoints, dependencias, datos reales ni APK. #651 conserva el marco móvil, las preferencias y la configuración del PIN; #654 consume ese contrato sin duplicarlo. Los recortes privados y el HTML fuente no entran a Git.
