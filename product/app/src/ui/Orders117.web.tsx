import { Agenda117 } from './Agenda117.web';
import { OrderDetail117 } from './OrderDetail117.web';
import { agendaStyle117 } from './agendaStyle117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import type { OrdersProps117 } from '../order/orderTypes117';
import { useOrders117 } from './useOrders117';

export function Orders117(props: OrdersProps117) {
  const h = useOrders117(props);
  const initialLoading = h.busy && h.rows.length === 0 && h.error === '';
  const hideAgenda = h.selected !== null || initialLoading || (h.error !== '' && h.rows.length === 0);

  return (
    <div className="answer117 book117 orders117" data-testid="orders-shell">
      <style>{answerStyle117 + bookingStyle117 + agendaStyle117}</style>
      <div className="wrap">
        {h.error !== '' ? (
          <div className="panel">
            <div className="msg warn" role="alert">{h.error}</div>
            <div className="actions">
              <button type="button" className="btn light" onClick={h.refresh} disabled={h.busy}>
                Reintentar
              </button>
            </div>
          </div>
        ) : null}

        {initialLoading ? (
          <div className="panel" role="status" aria-live="polite">
            <p>Cargando pedidos…</p>
          </div>
        ) : null}

        {h.notice !== '' ? (
          <div className="panel" role="status" aria-live="polite">
            <p>{h.notice}</p>
            {h.conflictId !== '' ? (
              <div className="row">
                <button type="button" className="btn light" data-testid="order-conflict-dismiss" disabled={h.busy} onClick={() => { void h.dismissNotice(); }}>
                  Entendido
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {h.selected !== null ? <OrderDetail117 props={props} h={h} item={h.selected} /> : null}

        <div hidden={hideAgenda} style={hideAgenda ? { display: 'none' } : undefined} aria-hidden={hideAgenda || undefined}>
          <Agenda117 props={props} h={h} />
        </div>
      </div>
    </div>
  );
}
