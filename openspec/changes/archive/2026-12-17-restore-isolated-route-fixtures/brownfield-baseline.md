# Base de trabajo

La app compilada pasó en Edge. Al repetir el laboratorio de #459, la copia temporal de Metro no encuentra el módulo de #465. La configuración de #467 necesita además el lector de recursos. #394 trata de una preferencia y #447 de datos de prueba, no de la construcción del laboratorio.

[web-route-fixture](../../../../product/app/scripts/web-route-fixture.mjs) copia la configuración de Metro y permite que cada prueba añada Babel. El [control de reemplazos](../../../../product/app/scripts/fixture-patches.test.mjs) solo detecta texto ausente. La ejecución de [Bienvenida](../../../../product/app/scripts/test-welcome-117.mjs) terminó antes de abrir Edge por la ausencia de scripts/metro-cache-version.cjs. La copia necesita también scripts/entry-art-117.cjs. La [entrada conectada](../../../../docs/residencia/evidence/E-467-medios-bienvenida.md) se verifica directamente sobre la compilación de producto y no depende de esta copia.
