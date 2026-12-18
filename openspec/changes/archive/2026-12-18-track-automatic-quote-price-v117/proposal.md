## Why

El repositorio permite un precio ligado a una referencia o escrito a mano. En #48 el límite por presupuesto se aplica como una edición manual, por lo que el valor puede quedar congelado al cambiar la receta. En el HTML v1.17 se recalcula mientras no se fije un importe, también al entrar por presupuesto. #434 cubrió la aritmética y #478 prepara los importes iniciales.

## What Changes

- Distinguir en la lectura del editor v1.17 tres decisiones de precio por opción. Automática con presupuesto, ligada a una referencia regular elegida y fijada por la persona.
- Comprobar cambios en la receta y en los costos, promoción y descuento explícitos, retorno al automático, referencia que desaparece y cantidades fraccionarias con adicionales sin factor.

## Capabilities

### Modified Capabilities

- `product-quoting` especifica las decisiones de precio para una opción en el editor v1.17.

## Impact

[#482](https://github.com/IgnacioBarEsp/maca-cotizador/issues/482). Congelar el límite como precio manual, perder una decisión de cobro, aplicar factor a un extra, usar una referencia ajena o trasladar un motivo entre opciones. Quedan fuera el guardado, la distribución y las pantallas. Sin nuevas dependencias.
