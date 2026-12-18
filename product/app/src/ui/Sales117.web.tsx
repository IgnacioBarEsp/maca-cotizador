import { useEffect, useMemo, useRef, useState } from 'react';
import type { Sale543 } from '../order/sales117';
import { sales117, startSales117 } from '../order/sales117';
import { formatMoney } from '../catalog/format';
import { purchaseStyle117 } from './purchaseStyle117';

export type SalesProps117 = {
  today: string;
  snapshot: string;
  load: () => Promise<Sale543[]>;
  back: () => void;
};

type SalesLoadState117 =
  | { snapshot: string; status: 'loading' }
  | { snapshot: string; status: 'error' }
  | { snapshot: string; status: 'ready'; rows: readonly Sale543[] };

const EMPTY_SALES_117: readonly Sale543[] = [];

const salesStyle117 = `
.sales117{
  overflow-x:hidden;
  overflow-y:auto;
  -webkit-overflow-scrolling:touch;
}
.sales117 *,
.sales117 *::before,
.sales117 *::after{
  box-sizing:border-box;
}
.sales117 > .salesHeader{
  width:100%;
  max-width:800px;
  margin:0 auto;
  padding:10px 20px 0;
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:0;
  min-width:0;
}
.sales117 .salesBack{
  display:inline-flex;
  align-items:center;
  min-height:48px;
  padding:0 6px;
  margin-left:-6px;
  border:0;
  background:transparent;
  color:var(--blue);
  font:600 .95rem/1.2 var(--ag-sans);
  text-decoration:underline;
  text-underline-offset:5px;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.sales117 .salesBack::before{
  content:"←";
  margin-right:6px;
  text-decoration:none;
}
.sales117 .salesBack:hover{
  color:var(--ink);
}
.sales117 .salesBack:focus-visible,
.sales117 .reportPeriods .link:focus-visible,
.sales117 .salesField input:focus-visible{
  outline:3px solid #183e76;
  outline-offset:3px;
  border-radius:2px;
}
.sales117 .salesHeader h1{
  margin:0;
  max-width:100%;
  color:var(--ink);
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.9rem,5vw,2.8rem);
  line-height:1.05;
  letter-spacing:.01em;
  overflow-wrap:anywhere;
}
.sales117 > .wrap{
  width:100%;
  max-width:800px;
  margin:0 auto;
  padding:14px 20px 32px;
  display:flex;
  flex-direction:column;
  gap:18px;
  min-width:0;
  flex:1 0 auto;
  overflow-wrap:anywhere;
}
.sales117 > .wrap > *,
.sales117 .stack > *,
.sales117 .reportPeriods > *,
.sales117 .salesTitle > *,
.sales117 .salesField{
  min-width:0;
  max-width:100%;
}
.sales117 .panel{
  width:100%;
  margin:0;
  padding:0;
}
.sales117 .stack{
  display:flex;
  flex-direction:column;
  gap:16px;
  min-width:0;
}
.sales117 .reportPeriods{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:0 20px;
}
.sales117 .reportPeriods .link{
  display:inline-flex;
  align-items:center;
  min-width:48px;
  min-height:48px;
  padding:0 1px;
  border:0;
  background:transparent;
  color:var(--blue);
  font:500 1rem/1.2 var(--ag-sans);
  text-decoration:underline;
  text-underline-offset:5px;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.sales117 .reportPeriods .link:hover{
  color:var(--ink);
}
.sales117 .two{
  display:flex;
  flex-wrap:wrap;
  align-items:flex-start;
  gap:12px 16px;
}
.sales117 .salesField{
  display:flex;
  flex-direction:column;
  gap:6px;
  flex:1 1 160px;
  min-width:0;
  color:var(--muted);
  font:600 .85rem/1.3 var(--ag-sans);
}
.sales117 .salesField span{
  overflow-wrap:anywhere;
}
.sales117 .salesField input[type="date"]{
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:48px;
  padding:8px 10px;
  border:1px solid #778499;
  border-radius:2px;
  background:var(--field);
  color:var(--ink);
  font:400 1rem/1.3 var(--ag-sans);
  accent-color:var(--blue);
}
.sales117 .salesNote{
  display:block;
  color:var(--muted);
  font-size:.85rem;
  line-height:1.45;
}
.sales117 .salesResults{
  min-width:0;
}
.sales117 .salesSheet{
  padding:18px 0 22px;
  border-top:1px solid #b6a789;
  border-bottom:1px solid #b6a789;
}
.sales117 .salesTitle{
  display:flex;
  justify-content:space-between;
  align-items:flex-end;
  gap:10px 16px;
  flex-wrap:wrap;
}
.sales117 .salesTitle > div:last-child{
  text-align:right;
}
.sales117 .salesTitle small{
  display:block;
  color:var(--muted);
  font-size:.85rem;
  line-height:1.4;
}
.sales117 .salesTitle h2{
  margin:0;
  color:#1c2630;
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:2rem;
  line-height:1.15;
  overflow-wrap:anywhere;
}
.sales117 .salesSheet h3{
  margin:18px 0 0;
  color:var(--ink);
  font-family:var(--ag-sans);
  font-weight:600;
  font-size:.9rem;
  line-height:1.3;
  overflow-wrap:anywhere;
}
.sales117 .salesSheet p{
  margin:18px 0 0;
  color:var(--muted);
}
.sales117 .salesTitle b{
  color:#1c2630;
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:1.35rem;
  line-height:1.2;
  overflow-wrap:anywhere;
}
.sales117 .collection,
.sales117 .rankBar{
  height:9px;
  margin:10px 0 15px;
  background:#98662c;
  border-radius:2px;
  overflow:hidden;
}
.sales117 .collection i,
.sales117 .rankBar i{
  display:block;
  height:100%;
  background:#204562;
}
.sales117 .rankBar{
  height:4px;
  background:#dfd9cc;
}
.sales117 .ranking{
  min-width:0;
}
.sales117 .ranking h2{
  margin:0;
  color:var(--ink);
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.45rem,4vw,1.85rem);
  line-height:1.15;
  overflow-wrap:anywhere;
}
.sales117 .ranking > small{
  display:block;
  margin-top:4px;
  color:var(--muted);
  font-size:.85rem;
  line-height:1.45;
}
.sales117 .ranking > div{
  padding-top:14px;
  min-width:0;
}
.sales117 .rankLine{
  display:flex;
  justify-content:space-between;
  align-items:baseline;
  gap:4px 12px;
  flex-wrap:wrap;
  min-width:0;
  font-size:1rem;
  line-height:1.35;
}
.sales117 .rankLabel{
  min-width:0;
  overflow-wrap:anywhere;
}
.sales117 .rankValue{
  min-width:0;
  color:var(--muted);
  text-align:right;
  overflow-wrap:anywhere;
  font-variant-numeric:tabular-nums;
}
.sales117 .salesMessage{
  margin:0;
  padding:14px 0;
  color:var(--muted);
  font-size:1rem;
  line-height:1.5;
}
.sales117 .salesMessage.salesWarn{
  color:#8a5a14;
}
.sales117 .salesMessage.salesError{
  color:#8f2f2f;
}
@media (max-width:420px){
  .sales117 .salesTitle > div:last-child{
    text-align:left;
  }
}
`;

function money117(value: number): string {
  return formatMoney(value).replace(/\.00$/, '');
}

export function Sales117(props: SalesProps117) {
  const { today, snapshot, back } = props;

  const [range, setRange] = useState<{ from: string; to: string }>(() => ({
    from: startSales117(today, 31),
    to: today,
  }));

  const [state, setState] = useState<SalesLoadState117>(() => ({
    snapshot,
    status: 'loading',
  }));

  const loadRef = useRef(props.load);
  loadRef.current = props.load;

  useEffect(() => {
    let active = true;
    setState({ snapshot, status: 'loading' });

    let pending: Promise<Sale543[]>;
    try {
      pending = Promise.resolve(loadRef.current());
    } catch {
      if (active) {
        setState({ snapshot, status: 'error' });
      }
      return () => {
        active = false;
      };
    }

    pending.then(
      (rows) => {
        if (!active) {
          return;
        }
        setState({ snapshot, status: 'ready', rows });
      },
      () => {
        if (!active) {
          return;
        }
        setState({ snapshot, status: 'error' });
      },
    );

    return () => {
      active = false;
    };
  }, [snapshot]);

  const current: SalesLoadState117 =
    state.snapshot === snapshot ? state : { snapshot, status: 'loading' };

  const rows = current.status === 'ready' ? current.rows : EMPTY_SALES_117;

  const view = useMemo(
    () => sales117(rows, range.from, range.to),
    [rows, range.from, range.to],
  );

  const setPeriod = (days: number) => {
    setRange({
      from: startSales117(today, days),
      to: today,
    });
  };

  const percentBar =
    view.kind === 'ok' && view.total > 0
      ? Math.min(100, Math.max(0, (view.paid / view.total) * 100))
      : 0;

  const maxRank =
    view.kind === 'ok' ? (view.ranking[0]?.count ?? 0) : 0;

  return (
    <div className="buy117 sales117" data-workshop-screen="Sales117" data-testid="sales-page">
      <style>{`${purchaseStyle117}\n${salesStyle117}`}</style>

      <header className="salesHeader">
        <button
          type="button"
          className="salesBack"
          data-testid="sales-back"
          onClick={back}
        >
          Volver
        </button>
        <h1>Ventas por temporada</h1>
      </header>

      <main className="wrap">
        <div className="panel stack">
          <div className="row reportPeriods">
            <button
              type="button"
              className="link"
              data-testid="sales-days-7"
              onClick={() => setPeriod(7)}
            >
              7 días
            </button>
            <button
              type="button"
              className="link"
              data-testid="sales-days-30"
              onClick={() => setPeriod(30)}
            >
              30 días
            </button>
            <button
              type="button"
              className="link"
              data-testid="sales-days-90"
              onClick={() => setPeriod(90)}
            >
              90 días
            </button>
          </div>

          <div className="two">
            <label className="salesField">
              <span>Desde</span>
              <input
                type="date"
                data-testid="sales-from"
                value={range.from}
                onChange={(event) =>
                  setRange((previous) => ({
                    ...previous,
                    from: event.target.value,
                  }))
                }
              />
            </label>
            <label className="salesField">
              <span>Hasta</span>
              <input
                type="date"
                data-testid="sales-to"
                value={range.to}
                onChange={(event) =>
                  setRange((previous) => ({
                    ...previous,
                    to: event.target.value,
                  }))
                }
              />
            </label>
          </div>

          <small className="salesNote">
            Pedidos por fecha de entrega, incluidos los de plataforma. Excluye
            cancelaciones. Los pagos corresponden a esos pedidos.
          </small>

          <div
            id="season"
            className="stack salesResults"
            aria-live="polite"
          >
            {current.status === 'loading' ? (
              <p className="salesMessage" role="status">
                Cargando ventas…
              </p>
            ) : current.status === 'error' ? (
              <p className="salesMessage salesError" role="alert">
                No se pudieron cargar las ventas.
              </p>
            ) : view.kind === 'invalid' ? (
              <p
                className="salesMessage salesWarn"
                role="status"
                data-testid="sales-invalid"
              >
                Elige una fecha inicial y otra igual o posterior.
              </p>
            ) : view.kind === 'empty' ? (
              <p
                className="salesMessage"
                role="status"
                data-testid="sales-empty"
              >
                No hay pedidos en estas fechas.
              </p>
            ) : view.kind !== 'ok' ? (
              <p className="salesMessage salesError" role="alert">
                No se pudieron calcular las ventas. Revisa los importes del periodo.
              </p>
            ) : (
              <>
                <section className="salesSheet">
                  <div className="salesTitle">
                    <div>
                      <small>Total acordado</small>
                      <h2 data-testid="sales-total">
                        {money117(view.total)}
                      </h2>
                    </div>
                    <div>
                      {view.count} {view.count === 1 ? 'pedido' : 'pedidos'}
                      <small>Promedio · {money117(view.average)}</small>
                    </div>
                  </div>

                  {view.total ? (
                    <>
                      <h3>{view.percent} % cobrado</h3>
                      <div className="collection" aria-hidden="true">
                        <i style={{ width: `${percentBar}%` }} />
                      </div>
                    </>
                  ) : (
                    <p>Sin importe por cobrar.</p>
                  )}

                  <div className="salesTitle">
                    <div>
                      <small>Cobrado</small>
                      <b data-testid="sales-paid">
                        {money117(view.paid)}
                      </b>
                    </div>
                    <div>
                      <small>Por cobrar</small>
                      <b data-testid="sales-balance">
                        {money117(view.balance)}
                      </b>
                    </div>
                  </div>
                </section>

                <section className="ranking" data-testid="sales-ranking">
                  <h2>Ramos más pedidos</h2>
                  <small>Por ramo, sin envíos ni detalles adicionales.</small>
                  {view.ranking.map((row, index) => {
                    const width =
                      maxRank > 0 ? (row.count / maxRank) * 100 : 0;
                    return (
                      <div key={`${row.label}:${index}`}>
                        <div className="rankLine">
                          <span className="rankLabel">{row.label}</span>
                          <span className="rankValue">
                            {row.count} · {money117(row.total)}
                          </span>
                        </div>
                        <div className="rankBar" aria-hidden="true">
                          <i style={{ width: `${width}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </section>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
