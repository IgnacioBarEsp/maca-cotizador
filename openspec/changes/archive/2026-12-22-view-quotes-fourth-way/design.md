# Diseño

- Variante A de P-34 (galería ux/11), elegida por delegación. Prototipo y capturas en `docs/residencia/ux/propuestas/cotizar-4/`.
- «Pendientes» es un filtro más (`pendientes`) del título-filtro existente, primero en la lista; no es una sección nueva. Orden: «Por responder», «Vencida», «Borrador», lo más nuevo primero (la misma clave que usaba Cotizar, movida a `pendingOrder`).
- Root abre la lista en «Pendientes» si hay alguna; si no, en «Todas las cotizaciones».
- Compatibilidad y rollback: nada se guarda distinto; revertir el PR devuelve el bloque anterior.
- Privacidad: datos ficticios en pruebas y capturas.
- Revisión adversarial (código y diseño) de otro asiento: pendiente antes de fusionar.
