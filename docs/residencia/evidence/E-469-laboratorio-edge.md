# Copia de los recorridos de Edge · #469

17 de diciembre de 2026 · base 1d26854b · [#469](https://github.com/IgnacioBarEsp/maca-cotizador/issues/469).

La [copia de laboratorio](../../../product/app/scripts/web-route-fixture.mjs) falló antes de abrir Bienvenida en Edge. Faltaba la dependencia local de Metro que se incorporó en [#465](E-465-cache-taller.md). El mismo mecanismo debe incluir el lector local de [#467](E-467-medios-bienvenida.md) cuando el ensayo utiliza Babel. Las exportaciones directas del producto en ambos cambios no usan la copia temporal.

## Reproducción y recuperación

Desde la raíz y con MACA_PLAYWRIGHT_MODULE apuntando a Playwright ejecuté por separado `node --test` sobre [Bienvenida](../../../product/app/scripts/test-welcome-117.mjs), [formularios](../../../product/app/scripts/test-entry-forms-117.mjs) y [descarte](../../../product/app/scripts/test-clienta-discard.mjs). Cada ensayo usó su propia carpeta temporal. Para las comparaciones visuales se proporcionó MACA_WELCOME_MEDIA_DIR al proceso de pruebas. Se introdujo una selección de compilación inválida y ajena al ensayo para comprobar su exclusión en el subproceso.

Bienvenida y formularios ejecutaron sus doce pruebas en Edge sin omisiones. El recorrido de descarte también regresó sin escribir. El tercero copia también Babel. Las pruebas mantienen sus aserciones de interfaz y el control de la navegación. No hay cambios en pantallas ni en los datos del taller.

El [control de la copia](../../../product/app/scripts/fixture-patches.test.mjs) conserva las pruebas previas de reemplazos de texto. La comprobación de Node detectó el módulo ausente en la lista incompleta y verificó la lista real contra las dos configuraciones. Se verificaron las variantes de mayúsculas, la conservación de valores ajenos y la inmutabilidad del entorno original.

Si falla la preparación, descartar el resultado temporal del ensayo, revisar los módulos de ambas configuraciones y reconstruir desde una carpeta nueva. No interpretar fallos de exportación como pruebas de interfaz. La reversión del cambio se hace por PR y requiere suspender el uso de la copia incompleta. No hay migración ni restauración de datos del taller.

## Revisión independiente

La primera revisión encontró que el entorno aún podía activar la entrada conectada dentro del laboratorio. Con los selectores sintéticos de entrada y taller coincidentes y sin permiso de invitada, reproduje la espera agotada al buscar la pestaña Clientas. Tras excluir la variante y los selectores de taller en el proceso hijo, la misma prueba pasó. También pasaron Bienvenida y formularios con el entorno restringido en el proceso principal. El verificador de dependencias ahora se comparte entre la lista real y la incompleta.

Segunda revisión sin Blocker, Major ni Minor abiertos. El aviso MODULE_TYPELESS_PACKAGE_JSON al importar TypeScript directamente en la comprobación del revisor corresponde a esa invocación de Node. Las pruebas del proyecto no lo emitieron. Implementación y pruebas de DeepSeek V4.1 Flash 1214 por OpenCode Go. Repetición independiente en Edge y Node.

Pasaron 1960 pruebas de app, 63 de scripts, las 62 del constructor y 43 validaciones OpenSpec. Project OS estable dos veces. Doctor 14 PASS, dos WARN por el árbol local y la deuda en GitHub, 13 SKIP y cero FAIL. La omisión del control remoto del doctor no sustituye la verificación en GitHub.
