// Fixture de navegador real (#657): filas sintéticas de Inicio y catálogo desde Cotizar con host protegido.
import * as React from 'react';
import { QuoteHome117 } from '../../src/ui/QuoteHomeScreen117';
import { CatalogScreen117 } from '../../src/ui/CatalogScreen117';
import { WorkshopFrame117 } from '../../src/ui/WorkshopFrame117';
import type { GestosInicioPort118 } from '../../src/ui/gestosInicio118';
import type { HomeAction117, HomeData117, HomeFeed117, HomeOpen117, HomeRow117 } from '../../src/ui/quoteHome117';
import { createHomeData117 } from './QuoteHome117Fixture';

type Registro118 = { tipo: string; id?: string; extra?: unknown };

declare global {
  // eslint-disable-next-line no-var
  var __MACA_GESTOS_INICIO_LOG__: Registro118[] | undefined;
}

function registrar(tipo: string, id?: string, extra?: unknown): void {
  if (typeof document === 'undefined') return;
  const actual = (globalThis.__MACA_GESTOS_INICIO_LOG__ ??= []);
  actual.push({ tipo, ...(id !== undefined ? { id } : {}), ...(extra !== undefined ? { extra } : {}) });
  document.body.dataset.gestosInicioLog = JSON.stringify(actual);
}

const FEED_FICTICIO: HomeFeed117 = {
  today: [
    { id: 'o1', title: 'Pedido ficticio uno', detail: 'Clienta Uno', badge: 'Listo', balance: '$200' },
    { id: 'o2', title: 'Pedido ficticio dos', detail: 'Clienta Dos', badge: 'Entregado' },
  ],
  drafts: [
    { id: 'q1', title: 'Ramo ficticio uno', detail: 'Clienta Uno', status: 'borrador' },
    { id: 'q2', title: 'Ramo ficticio dos', detail: 'Clienta Dos', status: 'aceptada', sent: true, answer: 'accepted', booked: true, orderId: 'o9', hasPayments: true },
  ],
  waiting: [
    { id: 'q3', title: 'Ramo por responder', detail: 'Clienta Tres', status: 'enviada', sent: true },
  ],
  review: [
    { id: 'q4', title: 'Envío por revisar', detail: 'Clienta Cuatro', status: 'enviada', sent: true },
  ],
  pending: 0,
};

export function GestosInicioFixture({ Gate: _Gate }: { Gate: unknown }): React.ReactElement {
  void _Gate;
  const catalog = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('vista') === 'catalogo';
  const [data, setData] = React.useState<HomeData117>(() => ({
    ...(() => {
      const base = createHomeData117({
        sessionKey: 'sesion-gestos-inicio',
        dateLabel: 'Martes, 22 de diciembre',
        save: 'local',
        state: 'filled',
      });
      return { ...base, bouquets: base.bouquets.map((bouquet) => ({ ...bouquet, favorite: false })) };
    })(),
    feed: FEED_FICTICIO,
  }));
  const [picked, setPicked] = React.useState<string | null>(null);

  React.useEffect(() => {
    globalThis.__MACA_GESTOS_INICIO_LOG__ = [];
    document.body.dataset.gestosInicioLog = '[]';
  }, []);

  const handleOpen = React.useCallback<HomeOpen117>((action: HomeAction117) => {
    registrar('home', 'id' in action ? action.id : undefined, action);
    if (action.kind === 'favorite') {
      const id = action.id;
      setData((previous) => ({
        ...previous,
        bouquets: previous.bouquets.map((bouquet) => (
          bouquet.id === id ? { ...bouquet, favorite: !bouquet.favorite } : bouquet
        )),
      }));
    }
    if (action.kind === 'quote') setPicked(action.id);
  }, []);

  const port = React.useMemo<GestosInicioPort118>(() => ({
    abrirCotizacion: (id) => { registrar('abrir-cotizacion', id); setPicked(id); },
    intencionCotizacion: (id, kind) => {
      if (kind === 'share') { registrar('preview', id); setPicked(id); }
      else registrar(kind, id);
    },
    archivarCotizacion: async (id, archived) => { registrar('archivar-cotizacion', id, archived); return true; },
    moverCotizacionAPapelera: async (id) => { registrar('mover-papelera', id); return `op-${id}`; },
    deshacerMoverCotizacion: async (id, opId) => { registrar('deshacer-papelera', id, opId); return true; },
    puedeGuardarRamo: true,
    abrirPedido: (orderId, receipt) => { registrar('abrir-pedido', orderId, receipt === true); },
    accionesPedido: (id) => {
      if (id !== 'o1' && id !== 'o2') return null;
      return {
        izq: [
          { t: 'Cobrar', ico: 'cobrar', tono: 'verde', run: () => registrar('cobrar', id) },
          { t: 'Entrega', ico: 'entrega', tono: 'azul', run: () => registrar('entrega', id) },
        ],
        menu: {
          t: id === 'o1' ? 'Pedido ficticio uno' : 'Pedido ficticio dos',
          s: `${id} · Listo`,
          items: [
            { t: 'Siguiente paso', ico: 'check', tono: 'verde', run: () => registrar('avanzar', id) },
            { t: 'Copiar folio', ico: 'copiar', run: () => registrar('copiar-folio', id) },
            { t: 'Cancelar pedido', ico: 'cancelar', tono: 'rojo', run: () => registrar('cancelar-pedido', id) },
          ],
        },
      };
    },
  }), []);

  const frame = (children: React.ReactNode): React.ReactElement => (
    <WorkshopFrame117
      current="home"
      night={false}
      reducedMotion={true}
      textScale={1}
      accountName={null}
      alerts={0}
      late={0}
      onOpen={() => undefined}
    >
      {children}
    </WorkshopFrame117>
  );

  const preview = picked !== null ? (
    <button
      type="button"
      data-testid="editor-preview"
      onClick={() => registrar('preview', picked)}
      style={{ position: 'fixed', right: 8, bottom: 8, minWidth: 48, minHeight: 48, zIndex: 50 }}
    >
      Compartir cotización
    </button>
  ) : null;

  return (
    <>
      <div data-gestos-host="1" data-testid="gestos-host" />
      {catalog ? frame(
        <CatalogScreen117
          night={false}
          textScale={1}
          data={data}
          onOpen={handleOpen}
        />,
      ) : frame(
        <QuoteHome117
          night={false}
          textScale={1}
          data={data}
          onOpen={handleOpen}
          gestos={port}
        />,
      )}
      {preview}
    </>
  );
}
