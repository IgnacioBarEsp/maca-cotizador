## 1. Preparación y evidencia

- [x] 1.1 Registrar la evidencia recibida del despliegue y el fallo Range en brownfield-baseline.md.
- [x] 1.2 Escribir guía de conexión del dominio en landing/README.md.
- [x] 1.3 Comprobar el paquete publicado, incluidos los recursos móviles, y cabeceras, 404, robots y MIME en el despliegue final. `qa-paquete.mjs` sobre el paquete; en `de01f4fe`, portada, `styles.css` y `app.js` idénticos a la rama y CSP igual a `_headers` ([E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md)).
- [x] 1.4 Resolver Range para audio y GLB; probar 206, Content-Range, bytes, rango inválido y reanudación real de audio. Audio: 206, `Content-Range` y 416 en ambas rutas; un salto en Edge con red limitada emitió `bytes=1048576-` y recibió 206. El GLB se descarga completo y `model-viewer` no pide rangos; no se ensayó su reanudación ([E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md)).

## 2. Calidad y operación

- [x] 2.1 Medir Lighthouse móvil en el despliegue final: rendimiento, accesibilidad, buenas prácticas y SEO ≥ 90; guardar informes y condiciones.
- [x] 2.2 Auditar accesibilidad con teclado, lector, movimiento reducido y tamaños móviles; corregir hallazgos y guardar evidencia. CX-L01a halló dos FAIL, corregidos en 2e2fe93 y 9832e80 y verificados en producción (CX-L01f). El lector real queda en SKIP y el Tab rápido como límite conocido, ambos anotados en E-049 ([E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md)).
- [x] 2.3 Escribir guía de Search Console con verificación por archivo y comprobarla con el titular cuando corresponda. La guía está en [landing/README.md](../../../landing/README.md); la verificación con la cuenta del titular queda para Ignacio.
- [x] 2.4 Verificar estados de carga y error, conectividad limitada, comparación visual con #195 y plataformas; registrar evidencia de ui. 404, 3G lenta (CX-L01a), 3D con texturas en móvil emulado y la tabla «Revisión visual» en [E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md). Sin cambios visuales frente a #195 salvo foco y texto ampliado. iPhone en SKIP.
- [x] 2.5 Verificar configuración, preview, salud y recuperación del despliegue anterior; registrar costos, licencias y aprobaciones aplicables sin activar servicios de pago. Ensayo de recuperación de 52 s (`034c566d` → `84ddfbcc`) en plan gratuito ([E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md)).
- [x] 2.6 Ejecutar validaciones de documentación y arneses activas y las declaradas en readiness; adjuntar evidencia al issue o PR. OpenSpec 19/19, `residency:state:check`, `project-os:check`, `debt:check` y enlaces relativos en [E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md); se adjunta al PR.

## 3. Cierre

- [x] 3.1 Revisión adversarial independiente de código y diseño, con cuatro preguntas y mínimos de 08; resolver Blockers y Majors. Código: Claude en la nube, 1 Blocker y 3 Major corregidos en 55f3cb9; CSP: 1 Major corregido en 9832e80. Diseño y accesibilidad: CX-L01a y CX-L01f ([E-049](../../../docs/residencia/evidence/E-049-landing-publicada.md)).
- [x] 3.2 Ejecutar `npm run sdd:ready:archive -- --change publish-landing-pages --run-local` y resolver fallos. PASS el 10 de diciembre tras el ensayo de recuperación y el assessment de deuda limpio.
- [x] 3.3 Archivar con OpenSpec local y sincronizar el constructor. El PR, la CI, la fusión y el cierre de #230 se registran en el issue después del archivo.
