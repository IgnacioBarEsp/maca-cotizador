# E-020 — Precios y descuentos (#121)

## Alcance comprobado

- PASS · 1.1. El gate de [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121) obtuvo 13 PASS y 0 FAIL en la fase de propuesta. Confirmó el item del proyecto Residencia MACA 2026, la dependencia #126 cerrada y las cuatro superficies. La línea base de implementación es [f5e2a62](https://github.com/IgnacioBarEsp/maca-cotizador/commit/f5e2a62), que incorpora la revisión de Claude y la decisión sobre el ejemplo de cada modo.

## Línea base

`npm test` en los paquetes de producto al iniciar la implementación.

| Paquete | Archivos Vitest | Pruebas Vitest | Pruebas Node | Resultado |
|---|---:|---:|---:|---|
| Shared | 9 | 93 | — | PASS |
| Server | 13 | 115 | — | PASS |
| App | 40 | 346 | 9 | PASS |

- WARN · El primer arranque de Server no encontró Vitest. `npm ci --no-audit --no-fund` restauró las dependencias fijadas y npm mencionó scripts de instalación de esbuild y workerd fuera de su lista explícita. La suite se ejecutó con las versiones fijadas sin cambiar manifiestos.
- Fixture · Ramo ficticio de dos tallos, paquete de $300 con tres unidades. Costo exacto $200. Con la base × 2.6, el completo cuesta $520. Con porcentaje 80 y factor propio × 1.8, las referencias son $416 y $360 respectivamente.

## Preparación y cálculo compartido

- PASS · 1.2. `workshop-pricing.test.ts` verifica la semilla 100/80/75, nombres libres, coma decimal, extremos de proporción, 1.11105 → 1.1111, retorno a la base inicial, base única, 11 precios, IDs repetidos, marca inválida y rechazo de cero cuantizado o desborde. Las suites existentes verifican adicionales a su propio precio y redondeo al centavo.
- PASS · 1.3. `catalog/repository.test.ts` verifica lectura repetible, ninguna operación al leer, el guardado conjunto de la lista y el modo, y la conservación del factor previo al cambiar de forma de calcular. Catálogo y Cotizar reciben el resolvedor de factores efectivos desde el mismo catálogo cargado.
- PASS · Shared: 97 pruebas. App: 346 de Vitest y 9 de Node. Ambos paquetes pasaron `npm run typecheck`.
