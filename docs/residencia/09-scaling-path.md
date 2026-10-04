# Ruta de escalamiento: cuándo y cómo pagar

- **Estado:** vigente desde la aprobación del [ADR-001](08-architecture-decision.md), el 3 de octubre de 2026 (#88).
- **Fecha de los precios:** 30 de septiembre de 2026. Antes de cada pago se vuelve a verificar el precio en la página oficial del proveedor.
- **Regla:** la arquitectura base cuesta USD 0 y ningún servicio pide tarjeta (D-037). **Nada de lo que sigue se activa sin la aprobación explícita de MACA**, porque las cuentas y los costos son suyos (D-023). Cada paso tiene un disparador medible; si no hay disparador, no se paga.

## Cómo se ve si hace falta escalar

- **Panel "Estado del sistema" de la app:**
  - último respaldo;
  - última sincronización por dispositivo;
  - almacenamiento usado;
  - operaciones pendientes.

  Se pone en rojo si el respaldo tiene más de 48 horas o la sincronización más de 24.
- **Consumo en Cloudflare:** se revisa en su panel cada semana durante la residencia y cada mes después, según el runbook. Cloudflare puede enviar correos cuando una cuenta gratuita se acerca a un límite diario, pero no publica un umbral oficial, así que no se depende de ellos. (Corregido el 1 de octubre: antes decía que llegaban al 50 % y al 80 %; revisión adversarial, A12.)
- **Un límite agotado no cobra ni pierde datos:** la app guarda todo localmente, muestra "Sin sincronizar desde…" y reintenta cuando el límite se reinicia, a medianoche UTC.

## Pasos de escalamiento

| # | Necesidad | Disparador | Qué contratar | Costo aproximado | Qué cambia | Qué no cambia |
|---|---|---|---|---|---|---|
| 1 | Más peticiones o más CPU | Más de 50 mil peticiones a `/api` al día, o más de 2.5 millones de filas leídas de D1, sostenidas una semana; o errores 429 o 1027 | Workers Paid | USD 5 al mes; incluye más peticiones, más CPU y los límites ampliados de D1 y KV, entre ellos 1,000 consultas por invocación | Ninguna línea de código: se cambia el plan y se sube el presupuesto de sentencias del Worker | Todo lo demás |
| 1b | Peticiones ajenas que agotan la cuota | La cuota diaria se agota sin que el uso de MACA lo explique (revisión adversarial, A23) | Un dominio propio (paso 4) con una regla de limitación de peticiones frente a `/api`. Antes de decidir se verifica si el plan gratuito del dominio la incluye | El costo del dominio | La ruta del Worker y la regla | El código y el protocolo |
| 2 | Recuperación más larga | MACA quiere deshacer errores de más de 7 días atrás | Workers Paid (el mismo del paso 1): Time Travel de 30 días | Incluido en el paso 1 | Ninguna | Todo |
| 3 | Más espacio para fotos o respaldos | KV por encima de 700 MB (70 % de 1 GB) | R2 para imágenes y respaldos (**pide tarjeta y cobra sin tope**; requiere alertas de gasto) | 10 GB gratis; después, unos USD 0.015 por GB al mes | El adaptador de almacenamiento del Worker pasa de KV a R2 | El protocolo, la app y las URL firmadas |
| 4 | Una dirección propia | MACA quiere una URL con su nombre en lugar de `workers.dev` | Un dominio, por ejemplo en el registrador de Cloudflare | Unos USD 10 a 15 al año | DNS y la ruta del Worker | El código |
| 5 | Más compilaciones o actualizaciones | Más de 15 builds al mes por plataforma, o más de 1,000 usuarios activos de EAS Update | EAS Starter, o builds locales | USD 19 al mes más consumo, o USD 0 con builds locales | Ninguna | Todo |
| 6 | iPhone sin renovación anual | MACA no quiere repetir cada año el registro ad hoc | App Store no listada, con la misma cuenta Apple | Incluido en la cuenta Apple (USD 99 al año); exige pasar la revisión de Apple y publicar un aviso de privacidad | La configuración de distribución de EAS | El código |
| 7 | Registro de Android (2027) | La verificación de desarrolladores de Android llega a México | Una cuenta de distribución limitada, gratuita hasta 20 dispositivos si sus términos aplican al caso de MACA, o la verificación completa | USD 0 o USD 25 una vez | Firmar con la cuenta registrada | El código |
| 8 | Android en Google Play | MACA quiere instalar desde la tienda | Google Play Console | USD 25 una vez | Publicación y aviso de privacidad | El código |
| 9 | Verificación en dos pasos para las usuarias | Se agrega un requisito de seguridad | Identity Platform con MFA; **el SMS requiere el plan Blaze, que pide tarjeta** | Según el uso | El vínculo pide el segundo factor | El protocolo y la credencial por dispositivo |
| 10 | Avisos aunque la app esté cerrada | MACA quiere recordatorios enviados desde el servidor | Servicio de push de Expo (gratuito), más FCM y APNs (este último requiere la cuenta Apple) | USD 0 adicional | El Worker envía push programados y la app registra su token | Los avisos locales siguen como respaldo |
| 11 | Más usuarias o roles | Una tercera persona o permisos distintos | Ampliar el allowlist y cambiar D-003 | USD 0 | Permisos por rol en el Worker y en la app | El protocolo |
| 12 | Varias sucursales | MACA abre otro punto de venta | Diseño multi-sucursal | Depende | El modelo de datos y los permisos (cambio grande) | La base técnica |
| 13 | Mucho más uso o mantenimiento difícil del protocolo | Decenas de usuarias, o el protocolo propio se vuelve costoso de mantener | Un motor de sincronización administrado (PowerSync, desde USD 49 al mes) | USD 49 al mes o más | El motor de sincronización | La interfaz `RecordStore` y las pantallas |

## Escenarios de costo

| Escenario | Qué incluye | Costo |
|---|---|---|
| Base (entrega) | Workers, D1, KV, Workflows y Firebase gratis; EAS gratis; APK; web | **USD 0** |
| Base con iPhone nativo | Lo anterior más la cuenta Apple | USD 99 al año (unos USD 8.25 al mes) |
| Crecimiento moderado | Lo anterior más Workers Paid y un dominio | Unos USD 6 al mes más USD 99 al año |
| Con tiendas | Lo anterior más Google Play y App Store no listada | Más USD 25 una vez |

## Cómo se aprueba un paso

1. El panel o una alerta muestran el disparador. Se registra la fecha y el dato, sin datos personales.
2. Se revisa el precio vigente en la página oficial.
3. MACA aprueba por escrito: quién, cuánto y desde cuándo.
4. Se hace el cambio en un change SDD, con su rollback. Por ejemplo, volver al plan gratuito si el disparador desaparece.
5. Se actualiza este documento.
