// Id de lote de #555 para la Papelera: válido para `binBatch117` (`[A-Za-z0-9_-]{1,64}`).
export function createBinBatch117(): string {
  const stamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  return `lote-${stamp}-${random}`;
}
