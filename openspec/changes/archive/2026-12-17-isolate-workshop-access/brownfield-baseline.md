# Línea base

En 0ba430f9 el Worker verifica Firebase y asocia dispositivos a una cuenta. La lista de acceso y la base de datos son globales dentro del entorno. La regla de fundadoras de product-foundation permite administración sin fila. La cola local distingue cuentas. #393 y #355 tratan presentación en la app y no aíslan recursos de servidor.

- `product/server/src/index.ts`
- `product/server/src/auth.ts`
- `product/server/src/accounts.ts`
- `product/app/src/shell/accountLink.ts`
- `openspec/specs/product-foundation/spec.md`

Mismo contrato v1 y mismo esquema. La entrada nueva se ensaya con un par D1 y KV exclusivo por taller, con una marca de operador en cada recurso. No se configura una ruta pública ni una migración. Se mantiene la validación Firebase y se verifica el rol en cada acceso. El modo anterior no se usa como respaldo cuando hay un error de configuración.
