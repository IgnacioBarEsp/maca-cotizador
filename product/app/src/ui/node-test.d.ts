// Types used only by the Node-based UI tests.
declare module 'node:fs' {
  export function readdirSync(path: string, options?: { recursive: true }): string[];
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readFileSync(path: string): Uint8Array;
  export function existsSync(path: string): boolean;
  export function copyFileSync(from: string, to: string): void;
  export function mkdtempSync(prefix: string): string;
  export function mkdirSync(path: string, options: { recursive: true }): void;
  export function rmdirSync(path: string): void;
  export function rmSync(path: string, options: { recursive: true; force: true }): void;
  export function unlinkSync(path: string): void;
  export function writeFileSync(path: string, data: string): void;
}
declare module 'node:os' {
  export function tmpdir(): string;
}
declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function dirname(path: string): string;
  export function resolve(...parts: string[]): string;
}
declare module 'node:module' {
  export function createRequire(path: string): (id: string) => unknown;
}
declare const __dirname: string;

declare module 'react-dom/server' {
  import type { ReactElement } from 'react';
  export function renderToStaticMarkup(element: ReactElement): string;
}
