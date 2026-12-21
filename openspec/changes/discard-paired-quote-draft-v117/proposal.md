## Why

La hoja v1.17 permite descartar el borrador y recuperarlo desde Mis cotizaciones. Hoy la web tiene la hoja y Mostrador, pero el descarte legado termina en cancelada y no permite recuperar un borrador pareado.

[Issue #635](https://github.com/IgnacioBarEsp/maca-cotizador/issues/635).

## What Changes

Desde el borrador, ⋮ abre Opciones de cotización. Descartar borrador abre la confirmación en hoja. Volver retorna al ⋮. Descartar devuelve a Mis cotizaciones tras acuse y ofrece Deshacer. Tres toques desde borrador, cuatro desde Mis cotizaciones y uno para recuperar. El resultado de Deshacer conserva el folio y devuelve foco a la ficha. La variante mantiene la posición y el rótulo de Deshacer. El aviso va al foco y permanece disponible mientras se actúe en él o hasta que se cierre, para quitar el límite inaccesible de siete segundos del HTML.

## Impact

El marcador reversible conserva receta, folio, fotos y vínculo con la persona. Revisar la identidad, sesión, revisión y estado al aplicar y recuperar. Si Enviar, Apartar o Mostrador se confirmó primero, el descarte no modifica datos. Si el descarte se confirmó primero, esos flujos no usan ese borrador. El arranque ignora la acción si el lector aún no entiende la marca. La versión de producción depende del lector compatible. Se excluyen otros prototipos y el rediseño del taller.
