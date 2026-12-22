import { useEffect, useMemo, useRef, useState } from 'react';
import type { Sale543 } from '../order/sales117';
import { sales117, salesBuckets117, salesTop117, startSales117 } from '../order/sales117';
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
.sales117{overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--k-bg,var(--paper));color:var(--k-ink,var(--ink))}
.sales117 *,.sales117 *::before,.sales117 *::after{box-sizing:border-box}
.sales117>.salesHeader{width:100%;max-width:960px;margin:0 auto;padding:10px 20px 0;display:flex;flex-direction:column;align-items:flex-start;min-width:0}
.sales117 .salesBack{display:inline-flex;align-items:center;min-height:48px;padding:0 6px;margin-left:-6px;border:0;background:transparent;color:var(--k-link,var(--blue));font:600 .95rem/1.2 var(--k-sans,var(--ag-sans));text-decoration:underline;text-underline-offset:5px;cursor:pointer}
.sales117 .salesBack::before{content:"←";margin-right:6px;text-decoration:none}
.sales117 .salesBack:hover{color:var(--k-ink,var(--ink))}
.sales117 .salesBack:focus-visible,.sales117 .reportPeriods button:focus-visible,.sales117 .salesField input:focus-visible,.sales117 summary:focus-visible{outline:3px solid #155eef;outline-offset:2px;border-radius:4px}
.sales117 .salesHeader h1{margin:0;max-width:100%;color:var(--k-ink,var(--ink));font-family:var(--k-serif,var(--ag-serif));font-weight:400;font-size:clamp(2rem,5vw,2.8rem);line-height:1.05;letter-spacing:.01em;overflow-wrap:anywhere}
.sales117>.wrap{width:100%;max-width:960px;margin:0 auto;padding:14px 20px 40px;display:flex;flex-direction:column;gap:22px;min-width:0;flex:1 0 auto;overflow-wrap:anywhere}
.sales117>.wrap>*,.sales117 .stack>*,.sales117 .salesField{min-width:0;max-width:100%}
.sales117 .panel{width:100%;margin:0;padding:0}
.sales117 .stack{display:flex;flex-direction:column;gap:16px;min-width:0}
.sales117 .reportPeriods{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.sales117 .reportPeriods button{min-width:48px;min-height:48px;padding:8px 16px;border:1px solid var(--k-rule2,#8e8474);border-radius:999px;background:transparent;color:var(--k-link,var(--blue));font:600 .95rem/1.2 var(--k-sans,var(--ag-sans));cursor:pointer}
.sales117 .reportPeriods button[aria-pressed=true]{background:var(--k-fill,var(--blue));border-color:var(--k-fill,var(--blue));color:var(--k-fillInk,#fff)}
.sales117 .two{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px 16px}
.sales117 .salesField{display:flex;flex-direction:column;gap:6px;flex:1 1 9rem;min-width:min(100%,9rem);color:var(--k-dim,var(--muted));font:600 .85rem/1.3 var(--k-sans,var(--ag-sans))}
.sales117 .salesField input[type="date"]{display:block;width:100%;min-height:48px;padding:8px 10px;border:1px solid var(--k-edge,#778499);border-radius:var(--k-rCtl,2px);background:var(--k-field,var(--field));color:var(--k-ink,var(--ink));font:400 1rem/1.3 var(--k-sans,var(--ag-sans));accent-color:var(--k-link,var(--blue))}
.sales117 .salesNote{display:block;color:var(--k-dim,var(--muted));font-size:.85rem;line-height:1.5}
.sales117 .salesResults{min-width:0}
.sales117 .kraft{position:relative;padding:22px 20px;border:1px solid #c9b797;border-radius:var(--k-rCard,4px);background:linear-gradient(145deg,#f4e7d0,#ead9bb);box-shadow:0 10px 24px -18px #4d3727;color:#2b241c}
.sales117 .salesSheet{display:grid;gap:16px}
.sales117 .salesTitle{display:flex;justify-content:space-between;align-items:flex-end;gap:10px 16px;flex-wrap:wrap;min-width:0}
.sales117 .salesTitle>div{min-width:0}
.sales117 .salesTitle>div:last-child{text-align:right}
.sales117 .salesTitle small{display:block;color:#665540;font-size:.82rem;line-height:1.4;text-transform:uppercase;letter-spacing:.05em}
.sales117 .salesTitle h2{margin:0;color:#241c15;font-family:var(--k-serif,var(--ag-serif));font-weight:400;font-size:clamp(2rem,6vw,3.1rem);line-height:1.05;overflow-wrap:anywhere}
.sales117 .salesTitle b{color:#241c15;font-family:var(--k-serif,var(--ag-serif));font-weight:400;font-size:1.45rem;line-height:1.2;overflow-wrap:anywhere}
.sales117 .salesPair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding-top:12px;border-top:1px solid #cdbb9d}
.sales117 .salesPair>div{min-width:0}
.sales117 .percentRow{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px}
.sales117 .percentRow h3{margin:0;color:#2b241c;font:600 .95rem/1.3 var(--k-sans,var(--ag-sans))}
.sales117 .banknotes{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 0;padding:0;list-style:none}
.sales117 .banknote{width:22px;height:28px;border:1px solid #7d643f;border-radius:3px;background:#f9efd9;position:relative;overflow:hidden;flex:none}
.sales117 .banknote::after{content:"";position:absolute;inset:3px;border:1px solid #b59b70;border-radius:2px}
.sales117 .banknote>i{position:absolute;left:0;right:0;bottom:0;display:block;background:#8a5a2b}
.sales117 .chartCard{padding:18px 0 0;border-top:1px solid #cdbb9d;min-width:0}
.sales117 .chartCard h2,.sales117 .ranking h2{margin:0;color:var(--k-ink,var(--ink));font-family:var(--k-serif,var(--ag-serif));font-weight:400;font-size:clamp(1.45rem,4vw,1.95rem);line-height:1.15;overflow-wrap:anywhere}
.sales117 .chartCard>small,.sales117 .ranking>small{display:block;margin-top:4px;color:var(--k-dim,var(--muted));font-size:.85rem;line-height:1.5}
.sales117 .chartScroll{width:100%;min-width:0;overflow:hidden;margin-top:12px}
.sales117 .chartSvg{display:block;width:100%;height:auto;color:var(--k-ink,var(--ink))}
.sales117 .legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:8px 0 0;padding:0;list-style:none;font-size:.83rem;color:var(--k-dim,var(--muted))}
.sales117 .legend i{display:inline-block;width:11px;height:11px;margin-right:5px;border-radius:2px;vertical-align:-1px}
.sales117 .tableScroll{width:100%;max-width:100%;margin-top:10px;overflow-x:auto;-webkit-overflow-scrolling:touch}
.sales117 .tableScroll:focus-visible{outline:3px solid #155eef;outline-offset:2px;border-radius:4px}
.sales117 .dataTable{width:100%;border-collapse:collapse;font-size:.85rem}
.sales117 .dataTable th,.sales117 .dataTable td{padding:6px 4px;border-bottom:1px solid var(--k-rule,#e1d9ca);text-align:left;overflow-wrap:normal}
.sales117 .dataTable td:last-child,.sales117 .dataTable th:last-child{text-align:right}
.sales117 details>summary{min-height:48px;padding:12px 0;cursor:pointer;color:var(--k-link,var(--blue));font-weight:600;line-height:1.35}
.sales117 .ranking{min-width:0}
.sales117 .ranking>div{padding-top:14px;min-width:0}
.sales117 .rankLine{display:flex;justify-content:space-between;align-items:baseline;gap:4px 12px;flex-wrap:wrap;min-width:0;font-size:1rem;line-height:1.35}
.sales117 .rankLabel{min-width:0;overflow-wrap:anywhere}
.sales117 .rankValue{min-width:0;color:var(--k-dim,var(--muted));text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.sales117 .rankBar{height:6px;margin:8px 0 4px;background:var(--k-rule,#e1d9ca);border-radius:999px;overflow:hidden}
.sales117 .rankBar i{display:block;height:100%;background:var(--k-gold,#805110)}
.sales117 .salesMessage{margin:0;padding:14px 0;color:var(--k-dim,var(--muted));font-size:1rem;line-height:1.5}
.sales117 .salesMessage.salesWarn{color:#8a5a14}
.sales117 .salesMessage.salesError{color:var(--k-red,#8f2f2f)}
.sales117 .salesLive{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media (max-width:480px){
  .sales117>.salesHeader,.sales117>.wrap{padding-left:16px;padding-right:16px}
  .sales117 .salesTitle>div:last-child{text-align:left}
  .sales117 .kraft{padding:18px 14px}
}
@media (prefers-reduced-motion:reduce){.sales117 *{transition:none!important;animation:none!important}}
`;

function money117(value: number): string {
  return formatMoney(value).replace(/\.00$/, '');
}

export function Sales117(props: SalesProps117) {
  const { today, snapshot, back } = props;

  const [range, setRange] = useState<{ from: string; to: string }>(() => ({
    from: startSales117(today, 30),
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
      if (active) setState({ snapshot, status: 'error' });
      return () => { active = false; };
    }

    pending.then(
      (rows) => { if (active) setState({ snapshot, status: 'ready', rows }); },
      () => { if (active) setState({ snapshot, status: 'error' }); },
    );
    return () => { active = false; };
  }, [snapshot]);

  const current: SalesLoadState117 = state.snapshot === snapshot ? state : { snapshot, status: 'loading' };
  const rows = current.status === 'ready' ? current.rows : EMPTY_SALES_117;
  const view = useMemo(() => sales117(rows, range.from, range.to), [rows, range.from, range.to]);
  const chart = useMemo(
    () => (view.kind === 'ok' ? salesBuckets117(rows, range.from, range.to) : null),
    [view.kind, rows, range.from, range.to],
  );

  const setPeriod = (days: number) => {
    setRange({ from: startSales117(today, days), to: today });
  };
  const activePeriod = ([7, 30, 90] as const).find((days) => {
    try { return range.from === startSales117(today, days) && range.to === today; } catch { return false; }
  });

  return (
    <div className="buy117 sales117" data-workshop-screen="Sales117" data-testid="sales-page">
      <style>{`${purchaseStyle117}\n${salesStyle117}`}</style>
      <div className="salesLive" role="status" aria-live="polite">
        {current.status === 'loading' ? 'Cargando ventas…' : view.kind === 'ok' ? `Ventas del periodo: ${money117(view.total)}.` : ''}
      </div>

      <header className="salesHeader">
        <button type="button" className="salesBack" data-testid="sales-back" onClick={back}>
          Volver
        </button>
        <h1>Ventas por temporada</h1>
      </header>

      <main className="wrap">
        <div className="panel stack">
          <div className="reportPeriods" role="group" aria-label="Periodo de ventas">
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                data-testid={`sales-days-${days}`}
                aria-pressed={activePeriod === days}
                onClick={() => setPeriod(days)}
              >
                {days} días
              </button>
            ))}
          </div>

          <div className="two">
            <label className="salesField">
              <span>Desde</span>
              <input
                type="date"
                data-testid="sales-from"
                value={range.from}
                onChange={(event) => setRange((previous) => ({ ...previous, from: event.target.value }))}
              />
            </label>
            <label className="salesField">
              <span>Hasta</span>
              <input
                type="date"
                data-testid="sales-to"
                value={range.to}
                onChange={(event) => setRange((previous) => ({ ...previous, to: event.target.value }))}
              />
            </label>
          </div>

          <small className="salesNote">
            Pedidos por fecha de entrega, incluidos los de plataforma. Excluye cancelaciones. Los pagos corresponden a esos pedidos.
          </small>

          <div id="season" className="stack salesResults" aria-live="polite">
            {current.status === 'loading' ? (
              <p className="salesMessage" role="status">Cargando ventas…</p>
            ) : current.status === 'error' ? (
              <p className="salesMessage salesError" role="alert">No se pudieron cargar las ventas.</p>
            ) : view.kind === 'invalid' ? (
              <p className="salesMessage salesWarn" role="status" data-testid="sales-invalid">
                Elige una fecha inicial y otra igual o posterior.
              </p>
            ) : view.kind === 'empty' ? (
              <p className="salesMessage" role="status" data-testid="sales-empty">
                No hay pedidos en estas fechas.
              </p>
            ) : view.kind !== 'ok' ? (
              <p className="salesMessage salesError" role="alert">
                No se pudieron calcular las ventas. Revisa los importes del periodo.
              </p>
            ) : (
              <>
                <section className="kraft salesSheet" aria-label="Resumen de ventas">
                  <div className="salesTitle">
                    <div>
                      <small>Total acordado</small>
                      <h2 data-testid="sales-total">{money117(view.total)}</h2>
                    </div>
                    <div>
                      {view.count} {view.count === 1 ? 'pedido' : 'pedidos'}
                      <small>Promedio · {money117(view.average)}</small>
                    </div>
                  </div>

                  <div className="percentRow">
                    <h3>{view.percent} % cobrado</h3>
                    <ul className="banknotes" data-testid="sales-banknotes" aria-label={`${view.percent} % cobrado; ${Math.round(view.percent / 10)} de 10 billetes`}>
                      {Array.from({ length: 10 }, (_, index) => {
                        const fill = Math.max(0, Math.min(10, view.percent - index * 10)) / 10;
                        return (
                          <li key={index} className="banknote" data-filled={fill >= 1 ? 'true' : 'false'}>
                            <i style={{ height: `${Math.round(fill * 100)}%` }} />
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="salesTitle salesPair">
                    <div>
                      <small>Cobrado</small>
                      <b data-testid="sales-paid">{money117(view.paid)}</b>
                    </div>
                    <div>
                      <small>Por cobrar</small>
                      <b data-testid="sales-balance">{money117(view.balance)}</b>
                    </div>
                  </div>
                </section>

                {chart !== null ? (
                  <section className="chartCard" data-testid="sales-chart" aria-labelledby="salesChartTitle">
                    <h2 id="salesChartTitle">Cobrado y por cobrar</h2>
                    <small>
                      {chart.kind === 'day' ? 'Por día de entrega.' : 'Por semana de entrega, empezando en lunes.'}
                    </small>
                    <div className="chartScroll">
                      <svg
                        className="chartSvg"
                        viewBox="0 0 640 230"
                        role="img"
                        aria-label={`Gráfica de cobrado y por cobrar por ${chart.kind === 'day' ? 'día' : 'semana'}`}
                      >
                        <title>Cobrado y por cobrar por {chart.kind === 'day' ? 'día' : 'semana'}</title>
                        <line x1="26" y1="180" x2="620" y2="180" stroke="currentColor" strokeOpacity=".35" />
                        {(() => {
                          const max = Math.max(1, ...chart.buckets.map((b) => b.paid + b.balance));
                          const step = 570 / Math.max(1, chart.buckets.length);
                          const bar = Math.min(28, Math.max(6, step * 0.48));
                          return chart.buckets.map((bucket, index) => {
                            const x = 34 + index * step;
                            const paidH = (Math.max(0, bucket.paid) / max) * 142;
                            const balanceH = (Math.max(0, bucket.balance) / max) * 142;
                            const yPaid = 180 - paidH;
                            const yBalance = yPaid - balanceH;
                            const showLabel = chart.buckets.length <= 10 || index % Math.ceil(chart.buckets.length / 8) === 0 || index === chart.buckets.length - 1;
                            return (
                              <g key={bucket.key}>
                                <rect x={x} y={yBalance} width={bar} height={Math.max(0, balanceH)} rx="2" fill="var(--k-vO,#f0a23a)" />
                                <rect x={x} y={yPaid} width={bar} height={Math.max(0, paidH)} rx="2" fill="var(--k-vG,#6f9d72)" />
                                {showLabel ? (
                                  <text x={x + bar / 2} y="202" textAnchor="middle" fontSize="10" fill="currentColor">
                                    {bucket.label}
                                  </text>
                                ) : null}
                                <title>{`${bucket.label}: cobrado ${money117(bucket.paid)}; por cobrar ${money117(bucket.balance)}`}</title>
                              </g>
                            );
                          });
                        })()}
                      </svg>
                    </div>
                    <ul className="legend" aria-label="Leyenda de la gráfica">
                      <li><i style={{ background: 'var(--k-vG,#6f9d72)' }} />Cobrado</li>
                      <li><i style={{ background: 'var(--k-vO,#f0a23a)' }} />Por cobrar</li>
                    </ul>
                    <details>
                      <summary>Ver tabla de cobrado y por cobrar</summary>
                      <div className="tableScroll" role="region" aria-label="Tabla de cobrado y por cobrar" tabIndex={0}>
                        <table className="dataTable">
                          <thead>
                            <tr><th scope="col">{chart.kind === 'day' ? 'Día' : 'Semana'}</th><th scope="col">Pedidos</th><th scope="col">Cobrado</th><th scope="col">Por cobrar</th></tr>
                          </thead>
                          <tbody>
                            {chart.buckets.map((bucket) => (
                              <tr key={bucket.key}>
                                <th scope="row">{bucket.label}</th>
                                <td>{bucket.orders}</td>
                                <td>{money117(bucket.paid)}</td>
                                <td>{money117(bucket.balance)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </section>
                ) : null}

                <section className="ranking" data-testid="sales-ranking" aria-labelledby="salesRankingTitle">
                  <h2 id="salesRankingTitle">Ramos más pedidos</h2>
                  <small>Por ramo, sin envíos ni detalles adicionales. Los cinco primeros y «Otros».</small>
                  {(() => {
                    const top = salesTop117(view.ranking);
                    const maxRank = top[0]?.count ?? 0;
                    return top.map((row, index) => (
                      <div key={`${row.label}:${index}`}>
                        <div className="rankLine">
                          <span className="rankLabel">{row.label}</span>
                          <span className="rankValue">{row.count} × {money117(row.total)}</span>
                        </div>
                        <div className="rankBar" aria-hidden="true">
                          <i style={{ width: `${maxRank > 0 ? (row.count / maxRank) * 100 : 0}%` }} />
                        </div>
                      </div>
                    ));
                  })()}
                  <details>
                    <summary>Ver tabla de ramos más pedidos</summary>
                    <div className="tableScroll" role="region" aria-label="Tabla de ramos más pedidos" tabIndex={0}>
                      <table className="dataTable">
                        <thead><tr><th scope="col">Ramo</th><th scope="col">Pedidos</th><th scope="col">Importe</th></tr></thead>
                        <tbody>
                          {salesTop117(view.ranking).map((row, index) => (
                            <tr key={`${row.label}:${index}`}>
                              <th scope="row">{row.label}</th><td>{row.count}</td><td>{money117(row.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </section>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
