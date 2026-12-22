import * as React from 'react';
import type { ImageSourcePropType } from 'react-native';
import { useGestosInicio118, type GestosInicioPort118 } from './gestosInicio118';
import { safeHomePhoto117 } from './quoteHome117';
import type { HomeData117, HomeOpen117, HomeRow117 } from './quoteHome117';
import { visibleSizes118, pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { BIN_NOTICE555 } from './MoveToBin555.web';
import { anunciarGestos118 } from './gestosWeb118';
import { quoteHome118Style } from './quoteHome118Style';
import {
  Glyph118,
  ModeArt118,
  QuotePhoto118,
  QuoteStateDetail118,
  SplitMoney118,
  VacioRamo118,
  collectHomeRows118,
  formatMoney118,
  homeRows118,
  quoteDetailKind118,
  splitQuoteTitle118,
  type QuoteViewRow118,
} from './quoteViews118';

type QuoteHome117Props = {
  night: boolean;
  textScale?: number;
  data: HomeData117;
  flower?: ImageSourcePropType;
  onOpen: HomeOpen117;
  /** #657 — mismas acciones autorizadas de QuoteDesk para las filas de Inicio. */
  gestos?: GestosInicioPort118;
};

type HomeFeedExt118 = HomeData117['feed'] & {
  recent?: readonly HomeRow117[];
  all?: readonly HomeRow117[];
  rows?: readonly HomeRow117[];
  quotes?: readonly HomeRow117[];
};

function useWide118(): boolean {
  const read = (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      if (typeof window.matchMedia === 'function') return window.matchMedia('(min-width:1024px)').matches;
    } catch { /* sin matchMedia */ }
    return window.innerWidth >= 1024;
  };
  const [wide, setWide] = React.useState(read);
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const update = (): void => setWide(read());
    let mq: MediaQueryList | null = null;
    try { mq = window.matchMedia('(min-width:1024px)'); } catch { /* sin matchMedia */ }
    if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', update);
    else if (mq && typeof (mq as unknown as { addListener?: (cb: () => void) => void }).addListener === 'function') {
      (mq as unknown as { addListener: (cb: () => void) => void }).addListener(update);
    }
    window.addEventListener('resize', update);
    update();
    return () => {
      if (mq && typeof mq.removeEventListener === 'function') mq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return wide;
}

function normalizeName118(value: string): string {
  try {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  } catch {
    return value.toLowerCase().trim();
  }
}

export function QuoteHome117(props: QuoteHome117Props) {
  return <QuoteHomeBody117 key={props.data.sessionKey} {...props} />;
}

function QuoteHomeBody117({ night, textScale, data, flower, onOpen, gestos }: QuoteHome117Props) {
  void flower;
  const wide = useWide118();
  const [confirmBin, setConfirmBin] = React.useState<QuoteViewRow118 | null>(null);
  const [moved, setMoved] = React.useState<{ id: string; title: string; opId: string; busy: boolean } | null>(null);
  const [binBusy, setBinBusy] = React.useState(false);
  const [binError, setBinError] = React.useState<string | null>(null);
  const today = React.useMemo(() => {
    const now = new Date();
    const p = (n: number) => (n < 10 ? `0${n}` : String(n));
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }, []);
  const avisoPedido = gestos?.avisoPedido ?? null;

  const feed = data.feed as HomeFeedExt118;
  const allRows = React.useMemo<QuoteViewRow118[]>(() => collectHomeRows118({
    drafts: feed.drafts as unknown as QuoteViewRow118[],
    waiting: feed.waiting as unknown as QuoteViewRow118[],
    review: feed.review as unknown as QuoteViewRow118[],
    ...(Array.isArray(feed.recent) ? { recent: feed.recent as unknown as QuoteViewRow118[] } : {}),
    ...(Array.isArray(feed.all) ? { all: feed.all as unknown as QuoteViewRow118[] } : {}),
    ...(Array.isArray(feed.rows) ? { rows: feed.rows as unknown as QuoteViewRow118[] } : {}),
    ...(Array.isArray(feed.quotes) ? { quotes: feed.quotes as unknown as QuoteViewRow118[] } : {}),
  }), [feed]);
  const recentRows = React.useMemo(() => homeRows118(allRows, wide), [allRows, wide]);

  useGestosInicio118({
    data,
    onOpen,
    port: gestos,
    eliminarCotizacion: (row) => { setBinError(null); setConfirmBin(row as unknown as QuoteViewRow118); },
  });

  React.useEffect(() => {
    if (!confirmBin) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || binBusy) return;
      event.preventDefault();
      event.stopPropagation();
      setConfirmBin(null);
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [confirmBin, binBusy]);

  const confirmMove = async (): Promise<void> => {
    const row = confirmBin;
    const mover = gestos?.moverCotizacionAPapelera;
    if (!row || binBusy) return;
    if (!mover) {
      setBinError('No se pudo mover a la papelera. Reintentar.');
      return;
    }
    setBinBusy(true);
    setBinError(null);
    try {
      const result = await mover(row.id);
      if (typeof result !== 'string' || result.length === 0) {
        setBinError('No se pudo mover a la papelera. Reintentar.');
        return;
      }
      setMoved({ id: row.id, title: row.title, opId: result, busy: false });
      setConfirmBin(null);
      if (typeof document !== 'undefined') anunciarGestos118(document, `${row.title}: a la Papelera. Ofrece Deshacer.`);
    } catch {
      setBinError('No se pudo mover a la papelera. Reintentar.');
    } finally {
      setBinBusy(false);
    }
  };

  const undoMove = async (): Promise<void> => {
    const current = moved;
    const undo = gestos?.deshacerMoverCotizacion;
    if (!current || current.busy) return;
    if (!undo) {
      setBinError('No se pudo deshacer. Reintentar.');
      return;
    }
    setMoved({ ...current, busy: true });
    setBinError(null);
    try {
      const result = await undo(current.id, current.opId);
      if (result === false) throw new Error('undo');
      setMoved(null);
      if (typeof document !== 'undefined') anunciarGestos118(document, 'Cotización devuelta a la lista.');
    } catch {
      setMoved((previous) => previous && previous.id === current.id ? { ...previous, busy: false } : previous);
      setBinError('No se pudo deshacer. Reintentar.');
    }
  };

  const scaleRaw = textScale ?? 1;
  const scale = Number.isFinite(scaleRaw) ? Math.min(2, Math.max(1, scaleRaw)) : 1;
  const rootStyle: React.CSSProperties = {
    ['--t' as string]: String(scale),
    ['--td' as string]: scale >= 1.5 ? '1.5' : '1',
  } as React.CSSProperties;
  const temp = (() => {
    const [, m, d] = today.split('-').map(Number);
    const md = (m ?? 0) * 100 + (d ?? 0);
    if (md >= 201 && md <= 214) return 'valentin';
    if (md >= 426 && md <= 510) return 'madres';
    if (md >= 1020 && md <= 1102) return 'muertos';
    if (md >= 1201 || md <= 106) return 'navidad';
    return undefined;
  })();

  const bouquetByName = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const bouquet of data.bouquets) map.set(normalizeName118(bouquet.name), bouquet.id);
    return map;
  }, [data.bouquets]);

  const photoForRow = (row: QuoteViewRow118, name: string): string | undefined => {
    const direct = safeHomePhoto117(data.photos?.get(row.id));
    if (direct) return direct;
    const fromRow = safeHomePhoto117(typeof row.photo === 'string' ? row.photo : undefined);
    if (fromRow) return fromRow;
    if (typeof row.modelId === 'string' && row.modelId.length > 0) {
      const byModel = safeHomePhoto117(data.photos?.get(row.modelId));
      if (byModel) return byModel;
    }
    const bouquetId = bouquetByName.get(normalizeName118(name));
    return bouquetId ? safeHomePhoto117(data.photos?.get(bouquetId)) : undefined;
  };

  const activeBouquets = data.bouquets.filter((bouquet) => bouquet.active && visibleSizes118(bouquet).length > 0);
  const quickSource = (data as unknown as { homeQuick?: { sold?: Readonly<Record<string, number>>; order?: readonly string[] } }).homeQuick;
  const soldByModel = (() => {
    const counts = new Map<string, number>();
    if (quickSource !== undefined && quickSource.sold !== undefined) {
      for (const [modelId, count] of Object.entries(quickSource.sold)) {
        if (typeof count === 'number' && Number.isFinite(count)) counts.set(modelId, count);
      }
      return counts;
    }
    const sales = (data as unknown as { sales?: readonly { cancelled?: boolean; options?: readonly { accepted?: boolean; modelId?: string }[] }[] }).sales;
    if (!Array.isArray(sales)) return counts;
    for (const sale of sales) {
      if (!sale || sale.cancelled === true) continue;
      for (const option of sale.options ?? []) {
        if (option?.accepted !== true || typeof option.modelId !== 'string') continue;
        counts.set(option.modelId, (counts.get(option.modelId) ?? 0) + 1);
      }
    }
    return counts;
  })();
  const activeOrder = new Map(activeBouquets.map((bouquet, index) => [bouquet.id, index] as const));
  const quickOrder = new Map<string, number>();
  if (Array.isArray(quickSource?.order)) {
    quickSource.order.forEach((id, index) => {
      if (typeof id === 'string' && !quickOrder.has(id)) quickOrder.set(id, index);
    });
  }
  const orderOf = (id: string): number => quickOrder.get(id) ?? activeOrder.get(id) ?? Number.MAX_SAFE_INTEGER;
  const orderedActive = [...activeBouquets].sort((a, b) => orderOf(a.id) - orderOf(b.id));
  const favorites = orderedActive.filter((bouquet) => bouquet.favorite === true);
  const rest = orderedActive
    .filter((bouquet) => bouquet.favorite !== true)
    .sort((a, b) => (soldByModel.get(b.id) ?? 0) - (soldByModel.get(a.id) ?? 0)
      || orderOf(a.id) - orderOf(b.id));
  const quickItems = wide ? [...favorites, ...rest].slice(0, 4) : [];

  const modeAction = (kind: 'start' | 'catalog' | 'budget') => onOpen({ kind });
  const defaultSizeId118 = (bouquet: typeof activeBouquets[number]): string | null => {
    // Canon: receta BASE / talla predeterminada del modelo (id null), nunca Chico por ser sizes[0].
    if (bouquet.sizes.some((size) => size.id === null)) return null;
    return visibleSizes118(bouquet)[0]?.id ?? bouquet.sizes[0]?.id ?? null;
  };
  const quickPriceCents = (bouquet: typeof activeBouquets[number]): number | null => {
    const priced = pricedSize117(bouquet, defaultSizeId118(bouquet), data.supplies, data.factors, data.season);
    return priced?.priceCents ?? null;
  };
  const quickText = (bouquet: typeof activeBouquets[number]): string => {
    const label = bouquet.favorite === true ? 'Favorito' : 'Se vende mucho';
    const cents = quickPriceCents(bouquet);
    if (cents === null) return label;
    return `${label} · ${formatMoney118(cents).replace(/\.00$/, '')}`;
  };

  return (
    <div
      className="m118-quote-home"
      data-m={night ? 'noche' : 'dia'}
      data-v="d"
      data-rel="1"
      data-forma="A"
      data-ifo="A"
      data-li="A"
      data-temp={temp}
      data-t={scale >= 1.5 ? '200' : undefined}
      style={rootStyle}
      data-testid="home-body"
    >
      <style>{quoteHome118Style}</style>
      <div className="wrap wide m118-wrap m118-wide m118-has-corner">
        <h1 tabIndex={-1} data-k="h1" data-testid="home-title">¿Cómo quieres cotizar hoy?</h1>
        <div className="modes" role="group" aria-label="Cómo cotizar">
          <button type="button" className="mode m2" data-act="mode" data-v="cero" data-k="mode-cero" data-testid="home-start" onClick={() => modeAction('start')}>
            <span className="mi" aria-hidden="true"><Glyph118 name="plus" /></span>
            <span className="grow"><span className="mt">Desde cero</span><span className="ms">Ramo a medida</span></span>
            <ModeArt118 art={2} />
          </button>
          <button type="button" className="mode m1" data-act="mode" data-v="ramos" data-k="mode-ramos" data-testid="home-catalog-mode" onClick={() => modeAction('catalog')}>
            <span className="mi" aria-hidden="true"><Glyph118 name="flower" /></span>
            <span className="grow"><span className="mt">Desde un ramo</span><span className="ms">Elige uno del catálogo</span></span>
            <ModeArt118 art={1} />
          </button>
          <button type="button" className="mode m3" data-act="mode" data-v="presupuesto" data-k="mode-presupuesto" data-testid="home-budget" onClick={() => modeAction('budget')}>
            <span className="mi" aria-hidden="true"><Glyph118 name="wallet" /></span>
            <span className="grow"><span className="mt">Por monto</span><span className="ms">Según el presupuesto</span></span>
            <ModeArt118 art={3} />
          </button>
        </div>
        <div className={quickItems.length > 0 ? 'ini-dos' : undefined}>
          <section className="blk ini-cot" aria-labelledby="h-cot" data-testid="home-quotes">
            <div className="blk-h">
              <span className="tile t4" aria-hidden="true"><Glyph118 name="quote" /></span>
              <h2 className="h2" id="h-cot" tabIndex={-1} data-k="h-cot">Mis cotizaciones</h2>
              <span className="right">
                <button type="button" className="link strong" data-act="cots" data-k="cots-all" data-testid="home-quotes-all" onClick={() => onOpen({ kind: 'quotes' })}>
                  Ver todas<span className="sr">{` las cotizaciones (${allRows.length})`}</span>
                </button>
              </span>
            </div>
            <div className="list qlist">
              {recentRows.length === 0 ? (
                <div className="empty">
                  <VacioRamo118 />
                  <p className="small">No hay cotizaciones abiertas.</p>
                </div>
              ) : recentRows.map((row) => {
                const parsed = splitQuoteTitle118(row.title, row.balance);
                const photo = photoForRow(row, parsed.name);
                return (
                  <button
                    key={row.id}
                    type="button"
                    className="row"
                    data-act="open-quote"
                    data-q={row.id}
                    data-k={`q-${row.id}`}
                    data-testid={`home-row-${row.id}`}
                    data-gestos-inicio-fila="quote"
                    data-gestos-inicio-id={row.id}
                    data-state={quoteDetailKind118(row)}
                    onClick={() => onOpen({ kind: 'quote', id: row.id })}
                  >
                    <span className="arch" aria-hidden="true"><QuotePhoto118 photo={photo} /></span>
                    <span className="grow">
                      <span className="who">{parsed.name}</span>
                      <QuoteStateDetail118 row={row} today={today} />
                    </span>
                    <span className="end">
                      {parsed.price ? <SplitMoney118 text={parsed.price} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
          {quickItems.length > 0 ? (
            <aside className="blk ini-ram" aria-labelledby="h-ram" data-testid="home-quick">
              <div className="blk-h">
                <span className="tile t2" aria-hidden="true"><Glyph118 name="flower" /></span>
                <h2 className="h2" id="h-ram" tabIndex={-1} data-k="h-ram">Para cotizar rápido</h2>
                <span className="right">
                  <button type="button" className="link strong" data-act="mode" data-v="ramos" data-k="ram-all" onClick={() => onOpen({ kind: 'catalog' })}>
                    Ver catálogo
                  </button>
                </span>
              </div>
              <div className="ini-ramos">
                {quickItems.map((bouquet) => {
                  const photo = safeHomePhoto117(data.photos?.get(bouquet.id));
                  return (
                    <button
                      key={bouquet.id}
                      type="button"
                      className="ini-r"
                      data-act="ini-pick"
                      data-v={bouquet.id}
                      data-k={`ini-${bouquet.id}`}
                      data-testid={`home-quick-${bouquet.id}`}
                      onClick={() => onOpen({ kind: 'bouquet', id: bouquet.id, sizeId: defaultSizeId118(bouquet) })}
                    >
                      <span className="archp"><QuotePhoto118 photo={photo} /></span>
                      <span className="rc-n">{bouquet.name}</span>
                      <span className="small">{quickText(bouquet)}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {confirmBin !== null ? (
        <div className="m118-modal-overlay" role="dialog" aria-modal="true" aria-label="Mover a la papelera" data-testid="home-bin-overlay">
          <div className="m118-modal-sheet" data-testid="home-bin-sheet">
            <h2>Mover a la papelera</h2>
            <p className="strong">{confirmBin.title}</p>
            <p>Se conserva completa. Puedes recuperarla después en Papelera.</p>
            {binError ? <p role="alert" aria-live="polite">{binError}</p> : null}
            <div className="m118-modal-actions">
              <button type="button" className="m118-modal-btn" data-testid="home-bin-keep" disabled={binBusy} onClick={() => { setConfirmBin(null); setBinError(null); }}>
                Conservar
              </button>
              <button type="button" className="m118-modal-btn primary" data-testid="home-bin-confirm" disabled={binBusy} onClick={() => { void confirmMove(); }}>
                {binBusy ? 'Moviendo…' : 'Mover a la papelera'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {moved !== null ? (
        <div className="m118-notice" role="status" aria-live="polite" data-testid="home-bin-notice">
          <p>{`${moved.title}. ${BIN_NOTICE555}`}</p>
          <button type="button" data-testid="home-bin-undo" disabled={moved.busy} onClick={() => { void undoMove(); }}>
            {moved.busy ? 'Restaurando…' : 'Deshacer'}
          </button>
          {binError ? <p role="alert" aria-live="polite">{binError}</p> : null}
        </div>
      ) : null}

      {avisoPedido !== null ? (
        <div className="m118-notice" role="status" aria-live="polite" data-testid="home-order-notice">
          <p role={avisoPedido.error === true ? 'alert' : undefined}>{avisoPedido.texto}</p>
          {avisoPedido.deshacer ? (
            <button
              type="button"
              data-testid="home-order-undo"
              disabled={avisoPedido.busy === true}
              onClick={() => {
                if (avisoPedido.busy === true) return;
                void Promise.resolve(avisoPedido.deshacer?.()).catch(() => undefined);
              }}
            >
              {avisoPedido.busy === true ? 'Deshaciendo…' : 'Deshacer'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
