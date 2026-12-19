import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Payment } from '../order/payments';
import { PaymentIssue117, type PaymentIssue117Props } from './PaymentIssue117.web';
import { byTestId, change, click, propsOf, settle, webScreen } from '../test/webDom';

const payment: Payment = {
  id: 'p1', orderId: 'o1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10',
  createdAt: '2026-12-10T18:00:00Z', createdBy: 'u1', note: null, reverses: null, replaces: null,
};
const now = new Date('2026-12-18T18:00:00Z');

function fieldsWith(issue: 'rechazado' | 'duplicado' | 'fecha_incorrecta' | null): Record<string, unknown> {
  return issue === null
    ? {}
    : { paymentChecks117: JSON.stringify({ p1: { issue, by: 'u1', at: '2026-12-10T18:00:00Z' } }) };
}

function issueProps(over: Partial<PaymentIssue117Props> & { fields?: Record<string, unknown> } = {}): PaymentIssue117Props {
  const { fields, ...rest } = over;
  const p = rest.payment ?? payment;
  return {
    order: { id: 'o1', folio: 'D1-0001', totalCents: 1000, state: 'confirmado', fields: fields ?? {}, buyer: 'Rosa Ficticia' },
    payment: p,
    payments: rest.payments ?? [p],
    buyer: 'Rosa Ficticia',
    folio: 'D1-0001',
    receiver: 'Tú',
    now,
    ...rest,
  } as PaymentIssue117Props;
}

const screen = webScreen();

describe('PaymentIssue117 montado', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('Major 2: muestra el error real dentro del diálogo abierto en role=alert', async () => {
    const onMark = vi.fn(async () => false);
    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      fields: fieldsWith(null),
      onMark,
      lastError: () => 'Otra persona cambió el pago primero. Revisa la fecha.',
    })));

    await change(byTestId(screen.container, 'issue-reason')!, 'duplicado');
    await click(byTestId(screen.container, 'issue-flag')!);

    const dialog = byTestId(screen.container, 'issue-sheet')!;
    const error = byTestId(screen.container, 'issue-error')!;
    expect(onMark).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(true);
    expect(dialog.contains(error)).toBe(true);
    expect(error.getAttribute('role')).toBe('alert');
    expect(error.textContent).toContain('Otra persona cambió el pago primero. Revisa la fecha.');
  });

  it('Minor: «El pago está bien» queda deshabilitado sin marca y muestra su causa', async () => {
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith(null) })));
    const ok = byTestId(screen.container, 'issue-ok')!;
    expect(propsOf(ok)?.disabled).toBe(true);
    expect(byTestId(screen.container, 'issue-ok-cause')?.textContent).toContain('Primero marca el pago para revisarlo.');

    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('duplicado') })));
    const enabled = byTestId(screen.container, 'issue-ok')!;
    expect(propsOf(enabled)?.disabled).toBe(false);
    expect(byTestId(screen.container, 'issue-ok-cause')).toBeNull();
  });

  it('Minor: el autor muestra el nombre de la cuenta o «Otra persona», nunca el uid', async () => {
    const raw = { ...payment, createdBy: 'uid-crudo-ficticio' };
    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      payment: raw,
      payments: [raw],
      author: 'uid-crudo-ficticio',
    })));
    expect(screen.container.textContent).toContain('Lo anotó Otra persona.');
    expect(screen.container.textContent).not.toContain('uid-crudo-ficticio');

    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      payment: raw,
      payments: [raw],
      author: 'uid-crudo-ficticio',
      authorName: 'Ana Ficticia',
    })));
    expect(screen.container.textContent).toContain('Lo anotó Ana Ficticia.');
    expect(screen.container.textContent).not.toContain('uid-crudo-ficticio');
  });

  it('Major 5: anular muestra «Pago anulado.» y Deshacer cancela sin escribir', async () => {
    const onVoid = vi.fn(async () => true);
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('rechazado'), onVoid })));

    await click(byTestId(screen.container, 'issue-void')!);
    await click(byTestId(screen.container, 'issue-confirm-void')!);
    const notice = byTestId(screen.container, 'issue-voided')!;
    expect(notice.textContent).toContain('Pago anulado.');
    expect(byTestId(screen.container, 'issue-undo')).toBeTruthy();
    expect(onVoid).not.toHaveBeenCalled();

    await click(byTestId(screen.container, 'issue-undo')!);
    await vi.advanceTimersByTimeAsync(20000);
    await settle();
    expect(onVoid).not.toHaveBeenCalled();
  });

  it('Major 5: vencer el plazo anula una sola vez', async () => {
    const onVoid = vi.fn(async () => true);
    const close = vi.fn();
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('rechazado'), onVoid, close })));

    await click(byTestId(screen.container, 'issue-void')!);
    await click(byTestId(screen.container, 'issue-confirm-void')!);
    expect(onVoid).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(7999);
    expect(onVoid).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await settle();
    expect(onVoid).toHaveBeenCalledTimes(1);
    expect(onVoid).toHaveBeenCalledWith(payment, payment, false);
    expect(close).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(20000);
    await settle();
    expect(onVoid).toHaveBeenCalledTimes(1);
  });

  it('Major 5: corregir fecha muestra «Fecha corregida.», Deshacer cancela y vencer escribe una vez', async () => {
    const onCorrect = vi.fn(async (_payment: Payment, _date: string, _next: Payment) => true);
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('fecha_incorrecta'), onCorrect })));

    await change(byTestId(screen.container, 'issue-fix-at')!, '2026-12-09T10:00');
    await click(byTestId(screen.container, 'issue-fix')!);
    await click(byTestId(screen.container, 'issue-confirm-correct')!);
    expect(byTestId(screen.container, 'issue-corrected')?.textContent).toContain('Fecha corregida.');
    expect(onCorrect).not.toHaveBeenCalled();

    await click(byTestId(screen.container, 'issue-undo')!);
    await vi.advanceTimersByTimeAsync(20000);
    await settle();
    expect(onCorrect).not.toHaveBeenCalled();

    await change(byTestId(screen.container, 'issue-fix-at')!, '2026-12-09T10:00');
    await click(byTestId(screen.container, 'issue-fix')!);
    await click(byTestId(screen.container, 'issue-confirm-correct')!);
    await vi.advanceTimersByTimeAsync(8000);
    await settle();
    expect(onCorrect).toHaveBeenCalledTimes(1);
    expect(onCorrect.mock.calls[0]![0]).toBe(payment);
    expect(onCorrect.mock.calls[0]![1]).toBe('2026-12-09T10:00');
    // M3: only the day changes; the capture instant is not rewritten to the corrected date.
    expect(onCorrect.mock.calls[0]![2]).toEqual({ ...payment, effectiveDate: '2026-12-09' });
  });

  it('Minor: el error de fecha queda ligado al campo con aria-invalid y aria-describedby', async () => {
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('fecha_incorrecta') })));
    const field = () => byTestId(screen.container, 'issue-fix-at')!;
    expect(field().getAttribute('aria-invalid')).toBeNull();
    expect(field().getAttribute('aria-describedby')).toBeNull();

    await change(field(), '2026-12-25T10:00');
    await click(byTestId(screen.container, 'issue-fix')!);
    const error = byTestId(screen.container, 'issue-error')!;
    expect(error.textContent).toBe('Elige una fecha distinta que ya haya pasado.');
    expect(error.getAttribute('id')).toBe('issue-error');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(field().getAttribute('aria-describedby')).toBe('issue-error');

    await change(field(), '2026-12-09T10:00');
    expect(field().getAttribute('aria-invalid')).toBeNull();
    expect(field().getAttribute('aria-describedby')).toBeNull();
  });

  it('Minor: «Recibió» no se inventa ni repite a quien anotó el pago', async () => {
    const other = { ...payment, createdBy: 'u2' };
    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      payment: other, payments: [other], receiver: undefined, recorder: 'Ana Ficticia', author: 'Otra persona',
    })));
    expect(screen.container.textContent).toContain('Lo anotó Otra persona.');
    expect(screen.container.textContent).not.toContain('Recibió');
    expect(screen.container.textContent).not.toContain('Ana Ficticia');

    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      payment: other, payments: [other], receiver: 'Ana Ficticia', author: 'Otra persona',
    })));
    expect(screen.container.textContent).toContain('Recibió Ana Ficticia. Lo anotó Otra persona.');
  });

  it('M1: un pago ya anulado por una reversa no vuelve a ofrecerse como marcado', async () => {
    const reversal: Payment = { ...payment, id: 'r1', amountCents: -400, reverses: 'p1', reviewIssue117: 'duplicado', reviewResult117: 'anulado' };
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('rechazado'), payments: [reversal, payment] })));
    expect(byTestId(screen.container, 'issue-void')).toBeNull();
    expect(propsOf(byTestId(screen.container, 'issue-ok')!)?.disabled).toBe(true);
  });

  it('Major 5: al desmontar con el aviso abierto encola la operación una sola vez', async () => {
    const onVoid = vi.fn(async () => true);
    await screen.mount(() => createElement(PaymentIssue117, issueProps({ fields: fieldsWith('rechazado'), onVoid })));

    await click(byTestId(screen.container, 'issue-void')!);
    await click(byTestId(screen.container, 'issue-confirm-void')!);
    expect(byTestId(screen.container, 'issue-voided')).toBeTruthy();
    expect(onVoid).not.toHaveBeenCalled();

    await screen.unmount();
    await settle();
    expect(onVoid).toHaveBeenCalledTimes(1);
    expect(onVoid).toHaveBeenCalledWith(payment, payment, true);
  });

  it('Major v10: con seed abre directo la confirmación con motivo, saldo y «Confirmar anulación»', async () => {
    const onVoid = vi.fn(async () => true);
    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      fields: fieldsWith(null), onVoid, seed: { kind: 'void', reason: 'duplicado' },
    })));
    const sheet = byTestId(screen.container, 'issue-sheet')!;
    expect(sheet.open).toBe(true);
    expect(sheet.textContent).toContain('¿Anular pago?');
    expect(sheet.textContent).toContain('Motivo: Duplicado');
    expect(sheet.textContent).toContain('Quedarán por cobrar $10.00.');
    expect(byTestId(screen.container, 'issue-confirm-void')?.textContent).toBe('Confirmar anulación');
    expect(onVoid).not.toHaveBeenCalled();
  });

  it('Major v10: con seed de corrección abre la confirmación con la fecha guardada', async () => {
    const onCorrect = vi.fn(async () => true);
    await screen.mount(() => createElement(PaymentIssue117, issueProps({
      fields: fieldsWith(null), onCorrect, seed: { kind: 'correct', date: '2026-12-09' },
    })));
    const sheet = byTestId(screen.container, 'issue-sheet')!;
    expect(sheet.textContent).toContain('¿Corregir fecha?');
    expect(sheet.textContent).toContain('Fecha correcta: 9 de diciembre');
    expect(byTestId(screen.container, 'issue-confirm-correct')).toBeTruthy();
  });
});
