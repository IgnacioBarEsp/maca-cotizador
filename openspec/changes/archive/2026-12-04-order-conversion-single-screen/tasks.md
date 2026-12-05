## 1. Línea base

- [x] 1.1 Registrar la línea base de `OrderWizard`, App y Shared en E-024 y validar el change con OpenSpec estricto (`openspec validate --all --strict`).

## 2. Implementación

- [x] 2.1 Rehacer `OrderWizard` y `OrderDepositFields` en una sola pantalla (alternativa A y P1–P6) con cabecera de ramo y clienta, filas en el lugar, retorno de foco en teclado, fecha calendario real y plegado de entrega al abrir anticipo.
- [x] 2.2 Limpiar campos ocultos al cambiar modalidad o apagar tarjeta (`buildCleanDeliveryInput`), proteger Atrás durante guardado y al salir con cambios (`confirmLeave`, P6), mantener el total visible sin anticipo y actualizar pruebas de render y `designContract.test.ts`.

## 3. Evidencia y revisión

- [x] 3.1 Verificar todos los flujos en Edge a 360 × 800 y 320 × 560 (`test-order-conversion.mjs`), 485 pruebas Vitest + 9 Node en App, 107 en Shared, `typecheck` y `export:web:local`.
- [x] 3.2 Ejecutar prueba en frío y primer vistazo con Gemma 4, revisión adversarial independiente (código y diseño) en Codex (`gpt-6.2-sol`), corregir todos los Blockers/Majors y completar E-024 y la preparación SDD.
