# E-017 — Pedidos (#123)

## Base local

- PASS · `origin/main` integrado en `734c946` con #125 y #128. `npm run project-os:sync:check` informó `IN_SYNC`.
- PASS · `npm run sdd:ready:propose -- --issue 123` obtuvo 13 PASS y 0 FAIL. El issue pertenece a Residencia MACA 2026.
- WARN · `npm ci` completó las cuatro instalaciones. npm reportó alertas de las dependencias fijadas en raíz, Worker y app, además de scripts de instalación sin aprobar en el Worker. Las suites locales se ejecutan con el lockfile fijado.
- PASS · Se leyó el [contrato visual](../ux/07-contrato-visual.md) antes de construir las pantallas. La referencia es la tarjeta «Lista para enviar».
- PASS · `npm ls --prefix product/app expo-notifications` muestra `57.0.21` exacta, MIT, compatible con Expo 57.
- PENDIENTE · Claude conserva el despliegue QA y rollback (5.1), el APK preview, alineación de 16 KB, Galaxy S21 y segundo teléfono (0.3, 5.2), la comparación del S21 y la revisión adversarial. Las pruebas locales usan datos ficticios.

