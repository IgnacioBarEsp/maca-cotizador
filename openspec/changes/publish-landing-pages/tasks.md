## 1. Preparación y evidencia

- [x] 1.1 Registrar la evidencia recibida del despliegue y el fallo Range en brownfield-baseline.md.
- [x] 1.2 Escribir guía de conexión del dominio en landing/README.md.
- [ ] 1.3 Comprobar el paquete publicado, incluidos los recursos móviles, y cabeceras, 404, robots y MIME en el despliegue final.
- [ ] 1.4 Resolver Range para audio y GLB; probar 206, Content-Range, bytes, rango inválido y reanudación real de audio.

## 2. Calidad y operación

- [x] 2.1 Medir Lighthouse móvil en el despliegue final: rendimiento, accesibilidad, buenas prácticas y SEO ≥ 90; guardar informes y condiciones.
- [ ] 2.2 Auditar accesibilidad con teclado, lector, movimiento reducido y tamaños móviles; corregir hallazgos y guardar evidencia.
- [ ] 2.3 Escribir guía de Search Console con verificación por archivo y comprobarla con el titular cuando corresponda.
- [ ] 2.4 Verificar estados de carga y error, conectividad limitada, comparación visual con #195 y plataformas; registrar evidencia de ui.
- [ ] 2.5 Verificar configuración, preview, salud y recuperación del despliegue anterior; registrar costos, licencias y aprobaciones aplicables sin activar servicios de pago.
- [ ] 2.6 Ejecutar validaciones de documentación y arneses activas y las declaradas en readiness; adjuntar evidencia al issue o PR.

## 3. Cierre

- [ ] 3.1 Revisión adversarial independiente de código y diseño, con cuatro preguntas y mínimos de 08; resolver Blockers y Majors.
- [ ] 3.2 Ejecutar `npm run sdd:ready:archive -- --change publish-landing-pages --run-local` y resolver fallos.
- [ ] 3.3 Archivar y sincronizar con OpenSpec local; cerrar mediante PR y CI cuando corresponda.
