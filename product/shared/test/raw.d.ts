// Vitest (Vite) loads test fixtures as text with the `?raw` suffix.
declare module '*?raw' {
  const text: string;
  export default text;
}
