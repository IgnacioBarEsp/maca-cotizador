import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// #550 v11: the stale intention is dropped in an effect, and a notice without its payment on screen says so.
describe('aviso de pago pendiente (#550 v11)', () => {
  const hook = readFileSync(join(__dirname, 'useOrders117.ts'), 'utf8');
  const notice = readFileSync(join(__dirname, 'PendingPayment117.web.tsx'), 'utf8');
  it('no borra intenciones durante el render', () => {
    const pendingBlock = hook.slice(hook.indexOf('const pending: PendingPayment117[]'), hook.indexOf('const staleKey'));
    expect(pendingBlock).not.toContain('removeDeferredPaymentIntent117(');
    expect(hook).toMatch(/useEffect\(\(\) => \{\s*if \(staleKey === ""\) return;/);
  });
  it('sin el pago a la vista, «Anular ahora» queda apagado y lo explica', () => {
    expect(notice).toContain('disabled={disabled || notice.amountCents === null}');
    expect(notice).toContain('Abre el pedido desde la agenda para revisarlo.');
  });
});
