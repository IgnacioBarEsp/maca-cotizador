# E-645 — Clientes y Club en el taller v1.18

Revisión independiente de [#645](https://github.com/IgnacioBarEsp/maca-cotizador/issues/645#issuecomment-7932538086). Variante P-134. Edge, datos ficticios, evidencias privadas sin versionar.

## Edge

- Directorio agrupa En curso y Sin pedido.
- Búsqueda por nombre con foco y resultado vacío.
- Próxima entrega y Resta visibles.
- Ficha abre el editor con Lía Ficticia preseleccionada.
- Club omite los pedidos que no ganaron sello.
- Reglas del Club con ventana accesible y devolución de foco.
- Canje con dedicatoria y Deshacer antes de entrega.
- Escritorio permite cambiar ficha junto al directorio.
- Reflujo al 200 % en 360, 390 y 1280 px.
- Cuatro canales para altas y edición compatible de Plataforma.
- Alta ofrece la ficha existente y no persiste otra.
- Mantener separadas, separar y reintentar.
- Foto y nota internas, externalShares vacío.
- Cliente a cotización montada y persistencia real de alta y reunión.

La suite de Edge montada pasó 10 de 10 con almacén y puertos de prueba. El recorrido de la ficha abre el editor con la clienta seleccionada. Falta vincular aquí la prueba del regreso tras editar la cotización. Las seis combinaciones de día y noche mantuvieron 0 px de desborde y 0 palabras partidas al 200 %. En el árbol accesible se verificaron nombre de controles, Enter, Escape y retorno de foco para los diálogos Cotizar y Contactar.

## Worker local y reversión

- Reunir y Deshacer persisten en Worker y D1 locales. Edge usa HttpTransport y rutas actuales con D1 migrado. También se verificaron alta persistente, recarga y oferta de coincidencia sin segunda escritura.
- El Worker c8eb86f9 lee con el enlace previo la ficha escrita por el candidato. Los dos bundles fijados se ejecutaron sobre el mismo D1 persistente. Pull autenticado y salud correctos.
- Workerd 794 de 794, incluidos cinco casos de teléfono. App 3380 de 3380. Dominio 1078 de 1078. Typecheck de las tres superficies. Publicación web 92 de 92 con Git Bash. Aviso conocido Workerd en E-038/E-054.
