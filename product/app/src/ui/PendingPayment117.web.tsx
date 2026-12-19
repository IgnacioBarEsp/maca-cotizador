import type { DeferredPaymentIntent117 } from '../order/deferredPayment117';

export type PendingPaymentProps117 = {
  notice: DeferredPaymentIntent117 & { buyer: string };
  disabled?: boolean;
  onApply: (intent: DeferredPaymentIntent117) => void | Promise<unknown>;
  onDiscard: (intent: DeferredPaymentIntent117) => void;
};

export function PendingPayment117({ notice, disabled, onApply, onDiscard }: PendingPaymentProps117) {
  const message = notice.kind === 'void'
    ? `La anulación del pago del folio ${notice.folio} no alcanzó a guardarse.`
    : `La corrección de la fecha del pago del folio ${notice.folio} no alcanzó a guardarse.`;
  return (
    <div className="panel" data-testid="orders-pending" role="alert">
      <p>{notice.buyer} · Folio {notice.folio}</p>
      <div className="msg warn">{message}</div>
      <div className="row">
        <button
          type="button"
          className="btn"
          data-testid="orders-pending-apply"
          disabled={disabled}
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
