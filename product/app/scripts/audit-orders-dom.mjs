export function auditOrdersDom(doc = document) {
  const issues = [];
  const rows = [...doc.querySelectorAll('[data-testid="order-write-row"]')];
  const stacks = [...doc.querySelectorAll('[data-testid="order-amount-stack"]')];
  const viewport = doc.documentElement.clientWidth;
  const tolerance = 1;
  const outside = (inner, outer) => inner.left < Math.max(outer.left, 0) - tolerance
    || inner.right > Math.min(outer.right, viewport) + tolerance;
  for (const row of rows) {
    const field = row.querySelector('input,textarea');
    if (!field) continue;
    const label = field.getAttribute('aria-label') ?? '';
    const outer = row.getBoundingClientRect();
    if (field.getBoundingClientRect().height < 48 || [...row.children].some((child) => outside(child.getBoundingClientRect(), outer))) {
      issues.push({ label, problem: 'campo fuera de su fila o menor de 48 px' });
    }
  }
  for (const stack of stacks) {
    const label = stack.firstElementChild;
    const node = label?.firstChild;
    if (!node || node.nodeType !== 3) continue;
    const outer = stack.getBoundingClientRect();
    const range = doc.createRange();
    for (const word of (node.textContent ?? '').matchAll(/\S+/gu)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const parts = [...range.getClientRects()];
      if (parts.length !== 1 || parts.some((part) => outside(part, outer) || part.top < outer.top - tolerance || part.bottom > outer.bottom + tolerance)) {
        issues.push({ label: label.textContent, problem: 'palabra partida o recortada' });
        break;
      }
    }
  }
  return { viewport, fields: rows.length, labels: stacks.length, issues };
}
