# Crítica externa UX móvil — Cuenta y Guardado (#174, ronda 1)
**Ganadora: B** (dos filas en Ajustes). Responde en 1 toque si se guardó sin mezclar identidad con sincronización (cumple #174), pero su hoja de contraseña debe pasar a vista completa o hoja expandible por el teclado virtual.
## Fallos por variante
- **A:** Entierra el guardado tras 4 filas de cuenta (~1.6 pantallas, incumple #174); la florista con prisa no ve al entrar a Ajustes si sus cambios subieron, y la hoja fija A2 colapsa con teclado y texto al 200 %.
- **B:** En B1 «2 por enviar» oculta que hay conflicto activo y falta de red; al 200 % chocan título y valor en 360 px; hereda la hoja fija A2 (y botón de contorno junto a «Cancelar», contra tabla 3 de 08).
- **C:** Exige 2 toques para ver el estado y 3 para «Guardar todo ahora»; en C1 mezcla chevrones (`›`) con acciones directas; C2 resiste mejor teclado/200 % (aunque rompe regla 9), pero carece de «Cancelar» explícito.
## Fallos transversales en los 5 criterios
- **Legibilidad al 200 %:** `.f`/`.scroll` con `overflow:hidden` y `.in`, `.btn`, `.back`, `.tabs` con `height` fijo recortan texto; en B1/C1 `.row.go` (`space-between`) enciman `Guardado y avisos` con `2 por enviar ›` sin `flex-wrap`; la hoja A2 desborda.
- **Objetivos de 48 px:** Los `<span>` de `.tabs` no aseguran 48×48 px táctiles; en A3 `.seg` junta pestañas estrechas; en A1/B2/C1 apilar `Cambiar de cuenta`, `Cerrar sesión` y `Borrar mi cuenta…` a 48 px justos facilita errores de pulgar con prisa.
- **Cambiar contraseña:** Muestra la clave nueva en plano sin control mostrar/ocultar (48×48 px); omite errores de reautenticación («Contraseña actual incorrecta»), bloqueo sin red, claves distintas, estado guardando y confirmación final.
- **Aviso de privacidad:** `↗` indica bien salida externa, pero agruparlo en el bloque de sesión (`Cerrar sesión`/`Cambiar contraseña`) mete ruido legal en una tarea urgente y fallará sin aviso si el teléfono está sin conexión.
- **Estado «2 por enviar»:** El gris neutro iguala cola pendiente con «sin conexión» y oculta el conflicto de Ramo Aurora (requiere aviso prioritario); falta «Todo guardado · hora», aviso en la pestaña Ajustes y evitar que «Guardar todo ahora» falle en seco sin red.
## Patrones de la industria recomendados
- **Apple HIG *Grouped List (Value Accessory + Disclosure Indicator)*** y **Material 3 *List item with trailing supporting text***: avalan B1 para mostrar estado en Ajustes, apilando el texto secundario debajo al 200 % (*Dynamic Type*).
- **Material 3 *Full-screen dialog*** y **Apple HIG *Sheets (.large detent, scrollable)***: reemplazan la hoja baja fija A2 para que 3 campos + teclado virtual + errores *inline* nunca tapen la acción principal.
- **Material 3 *Text fields (Password visibility toggle & Inline error text)*** y **Apple HIG *Secure Text Fields + Password AutoFill***: exigen botón mostrar/ocultar de 48 dp, llavero nativo y error bajo `Contraseña actual` si falla `signInWithPassword`.
- **Material 3 *Badges & Banner*** y **Apple HIG *Explicit Feedback / Sync Status***: diferenciar «Todo guardado», «Sin conexión · 2 en espera» (envío automático al reconectar) y «1 cambio con conflicto» (requiere revisión).
