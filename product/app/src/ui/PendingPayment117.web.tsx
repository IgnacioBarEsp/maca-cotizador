import { formatMoney, formatShopDate } from '../catalog/format';
import type { PendingPayment117 as PendingNotice117 } from './useOrders117';

export type PendingPaymentProps117 = {
  notice: PendingNotice117;
  now?: Date;
  disabled?: boolean;
  onApply: (intent: PendingNotice117) => void | Promise<unknown>;
  onDiscard: (intent: PendingNotice117) => void;
};

export function PendingPayment117({ notice, now, disabled, onApply, onDiscard }: PendingPaymentProps117) {
  const today = now ?? new Date();
  const message = notice.kind === 'void'
    ? 'La anulación del pago no alcanzó a guardarse.'
    : 'La corrección de la fecha del pago no alcanzó a guardarse.';
  const payment = [
    notice.amountCents !== null ? formatMoney(notice.amountCents) : '',
    notice.effectiveDate ? formatShopDate(notice.effectiveDate, today) : '',
  ].filter((part) => part !== '').join(' · ');
  return (
    <div className="panel" data-testid="orders-pending" role="status">
      <p>{notice.buyer} · Folio {notice.folio}</p>
      {payment !== '' ? <p data-testid="orders-pending-payment">{payment}</p> : null}
      <div className="msg warn">{message}</div>
      {notice.amountCents === null ? <p data-testid="orders-pending-missing">Abre el pedido desde la agenda para revisarlo.</p> : null}
      <div className="row">
        <button
          type="button"
          className="btn"
          data-testid="orders-pending-apply"
          disabled={disabled || notice.amountCents === null}
          onClick={() => { void onApply(notice); }}
        >
          {notice.kind === 'void' ? 'Anular ahora' : 'Corregir ahora'}
        </button>
        <button
          type="button"
          className="btn light"
          data-testid="orders-pending-discard"
          disabled={disabled}
          onClick={() => onDiscard(notice)}
        >
          Descartar
        </button>
      </div>
    </div>
  );
}
