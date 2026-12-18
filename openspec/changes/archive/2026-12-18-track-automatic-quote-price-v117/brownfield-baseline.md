# Base de trabajo

El repositorio permite un precio ligado a una referencia o escrito a mano. En #48 el límite por presupuesto se aplica como una edición manual, por lo que el valor puede quedar congelado al cambiar la receta. En el HTML v1.17 se recalcula mientras no se fije un importe, también al entrar por presupuesto. #434 cubrió la aritmética y #478 prepara los importes iniciales.

[repository.ts](../../../../product/app/src/quote/repository.ts), [quote.ts](../../../../product/shared/src/domain/quote.ts), [pricing.ts](../../../../product/shared/src/domain/pricing.ts), [budget.ts](../../../../product/shared/src/domain/budget.ts), [quote-parity.test.ts](../../../../product/shared/test/quote-parity.test.ts), [spec.md](../../../../openspec/specs/product-quoting/spec.md). Se conserva el contrato de las rutas ya distribuidas.
