# Crítica externa · AG-370 · apartar-353

Leí `tarea-gemini.md`, `prototipo-apartar-353.html` y `08`. No abrí PNG: critico estructura, no píxeles; el estado «Ya aceptó → Apartar el pedido → Deshacer» no está en el HTML y no lo pude verificar.

**Variantes.** A separa el hecho («Ya aceptó») del paso siguiente («Apartar el pedido», con Deshacer) y da una entrada nombrada en Pedidos con su cuenta. B funde aceptar y apartar en un toque y usa «+» al final de la agenda para algo que no agrega una fila igual. C esconde las aceptadas tras un «+» junto a «Hoy» y las abre en una hoja que navega, no captura.

**Veredicto.** A es la mejor y debe quedarse: es la única que enseña de dónde nace el pedido sin sacar la hoja de su alcance y resuelve los dos Sev 4 con un botón y una fila con nombre. B ahorra un toque pero crea un pedido sin pasar por sus datos, y su fila «Solo anotar que aceptó» compite con el botón; C pierde el descubrimiento y usa dos patrones donde no tocan. Mezcla: A, y repetir «Apartar el pedido» en la tarjeta aceptada.

**Hallazgos sobre A (estructura del HTML)**
- Blocker de evidencia — Las capturas `después-*` son la prueba del Sev 4 y del «Deshacer»; sin verlas, esta crítica no las valida y el change no puede cerrarse solo con el prototipo.
- Major — Editor: el botón vive en un pie fijo al fondo, tras un hueco y con borde superior. Regla 4: la acción vive junto a lo que mueve y nunca sola al fondo; regla 2 no admite ese divisor.
- Major — Tarjeta: tres salidas que se pisan («No le interesó», «No la mandé», «Cancelar cotización») entre cinco filas. Una florista no sabe cuál cierra la cotización: dejar una y mover el resto a ⋮.
- Major — Editor: 800 fijos, `overflow:hidden` y pie absoluto; al 200 % el pie puede tapar el formulario. Es mínimo de accesibilidad: verificar en la app y, si pasa, es Blocker.
- Minor — Pedidos: «Apartar un pedido ›» se ve igual que un pedido (misma fila, serif y ›) y la cuenta queda fuera del objetivo táctil; separarla con aire y meter el «2» en la fila.
- Minor — «Ver la cotización para enviar» mezcla ver y enviar; «Revisar y enviar» dice qué pasa.
- Question — ¿El pie se alcanza desde donde empieza la florista? El HTML no muestra lista → borrador → pie; si el borrador se abre en otra pantalla, el Sev 4 #1 sigue vivo.
- Question — ¿«Apartar» pide fecha u hora? Los pedidos de la agenda dicen «Sin hora»; si no pregunta, el pedido nace incompleto.
- Question — ¿«Deshacer» tras apartar borra el pedido o solo lo desmarca? Si lo borra, ¿qué pasa con lo ya escrito?

**Industria.** Square y QuickBooks convierten la cotización aceptada con una acción sobre ella; en Fresha la solicitud aceptada cae en la agenda. El resultado aparece donde vive el trabajo, con su cuenta, nunca detrás de un «+» genérico.
