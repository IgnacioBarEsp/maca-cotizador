export function auditOrdersDom(doc = document) {
  const issues = [];
  const visible = (node) => !node.closest('[aria-hidden="true"], [hidden], [inert]')
    && node.getClientRects().length > 0
    && doc.defaultView.getComputedStyle(node).visibility === 'visible';
  const rows = [...doc.querySelectorAll('[data-testid="order-write-row"]')].filter(visible);
  const stacks = [...doc.querySelectorAll('[data-testid="order-amount-stack"]')].filter(visible);
  const viewport = doc.documentElement.clientWidth;
  const tolerance = 1;
  const outside = (inner, outer) => inner.left < Math.max(outer.left, 0) - tolerance
    || inner.right > Math.min(outer.right, viewport) + tolerance;
  const exceedsHeight = (inner, outer) => inner.top < outer.top - tolerance
    || inner.bottom > outer.bottom + tolerance;
  for (const row of rows) {
    const field = row.querySelector('input,textarea');
    if (!field) continue;
    const label = field.getAttribute('aria-label') ?? '';
    const outer = row.getBoundingClientRect();
    if (field.getBoundingClientRect().height < 48 || [...row.children].some((child) => {
      const rect = child.getBoundingClientRect();
      return outside(rect, outer) || exceedsHeight(rect, outer);
    })) {
      issues.push({ label, problem: 'campo fuera de su fila o menor de 48 px' });
    }
    if (doc.activeElement === field) {
      const view = doc.defaultView;
      const style = view.getComputedStyle(row);
      const target = doc.elementFromPoint((outer.left + outer.right) / 2, outer.bottom - 2);
      const outline = view.getComputedStyle(field);
      const extraOutline = outline.outlineStyle === 'auto'
        || (outline.outlineStyle !== 'none' && parseFloat(outline.outlineWidth) > 0);
      if (style.borderTopColor !== 'rgb(117, 91, 0)' || parseFloat(style.borderTopWidth) < 1
        || !row.contains(target) || (extraOutline && outline.outlineColor !== style.borderTopColor)) {
        issues.push({ label, problem: 'foco dorado ausente, tapado o superpuesto por otro contorno' });
      }
      if (field.tagName === 'TEXTAREA' && field.scrollTop > tolerance) {
        issues.push({ label, problem: 'el inicio del texto largo queda oculto al terminar de escribir' });
      }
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
      if (parts.length !== 1 || parts.some((part) => outside(part, outer) || exceedsHeight(part, outer))) {
        issues.push({ label: label.textContent, problem: 'palabra partida o recortada' });
        break;
      }
    }
  }
  return { viewport, fields: rows.length, labels: stacks.length, issues };
}
