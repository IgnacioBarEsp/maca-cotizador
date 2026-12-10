// Tipos de Node que solo usa la prueba del contrato de flujo (#219); se suman a los de src/ui/node-test.d.ts.
declare module 'node:fs' {
  export function statSync(path: string): { isDirectory(): boolean };
}
