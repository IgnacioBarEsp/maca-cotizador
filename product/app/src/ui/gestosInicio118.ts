// Gestos de Inicio (pedidos/cotizaciones) y catálogo desde Cotizar (#657).
// Un solo motor (`gestosWeb118`), acciones ya existentes y puertos mínimos para no duplicar escritores/permisos.
import { useEffect, useRef } from 'react';
import {
  anunciarGestos118,
  registrarFilaGestos118,
  type AccionGestos118,
  type FilaGestos118,
  type MenuGestos118,
} from './gestosWeb118';
import {
  hayDomGestos118,
} from './gestosAdaptadores118';
import type { QuoteGestureIntentKind118 } from './quoteIntent118';
import type { HomeData117, HomeOpen117, HomeRow117 } from './quoteHome117';

/** Acciones de pedido que ya posee quien administra Agenda/useOrders; Inicio solo las muestra en su fila exacta. */
export type AccionesPedidoInicio118 = {
  menu?: MenuGestos118 | null;
  izq?: readonly AccionGestos118[];
};

/** Puertos mínimos que conectan Inicio con los flujos existentes de QuoteDesk (sin escribir dominio aquí). */
/** Aviso de una acción de pedido desde Inicio, con Deshacer real cuando el escritor lo permite. */
export type AvisoPedidoInicio118 = {
  token: number;
  texto: string;
  error?: boolean;
  busy?: boolean;
  deshacer?: () => Promise<boolean | void> | boolean | void;
};

export type GestosInicioPort118 = {
  abrirCotizacion?: (id: string) => void;
  /** #657 · Intención declarativa de cotización (la misma que usa Cotizaciones); sin cadenas de clic DOM. */
  intencionCotizacion?: (id: string, kind: QuoteGestureIntentKind118) => void;
  archivarCotizacion?: (id: string, archived: boolean) => Promise<boolean | void> | boolean | void;
  moverCotizacionAPapelera?: (id: string) => Promise<string | null | void> | string | null | void;
  deshacerMoverCotizacion?: (id: string, opId: string) => Promise<boolean | void> | boolean | void;
  puedeGuardarRamo?: boolean;
  abrirPedido?: (orderId: string, receipt?: boolean) => void;
  accionesPedido?: (id: string) => AccionesPedidoInicio118 | null;
  /** #657 · Aviso controlado por QuoteDesk para avances/archivo de pedidos de hoy. */
  avisoPedido?: AvisoPedidoInicio118 | null;
};

export type EliminarCotizacionInicio118 = (row: HomeRow117) => void;

export type AccionesFilaInicio118 = {
  izq: AccionGestos118[];
  menu: MenuGestos118 | null;
};

export type MetaCatalogoInicio118 = {
  titulo: string;
  subtitulo: string;
  esFavorito: boolean;
  cotizar: () => void;
  favorito: () => void;
};

export type OpcionesCotizacionInicio118 = {
  port?: GestosInicioPort118;
  abrir: (action: Parameters<HomeOpen117>[0]) => void;
  eliminar?: EliminarCotizacionInicio118;
  anunciar?: (texto: string) => void;
};

function anuncio(opts: OpcionesCotizacionInicio118, texto: string): void {
  if (opts.anunciar) opts.anunciar(texto);
  else if (typeof document !== 'undefined') anunciarGestos118(document, texto);
}

function useRefLatest118<T>(value: T): { current: T } {
  const ref = useRef<T>(value);
  ref.current = value;
  return ref;
}

/** Cotización de Inicio: bandeja Compartir; menú completo o solo lectura si ya es pedido. */
export function accionesCotizacionInicio118(
  row: HomeRow117,
  opts: OpcionesCotizacionInicio118,
): AccionesFilaInicio118 {
  const { port, abrir } = opts;
  const pick = (id: string): void => {
    if (port?.abrirCotizacion) port.abrirCotizacion(id);
    else abrir({ kind: 'quote', id });
  };
  const intencion = (kind: QuoteGestureIntentKind118): void => {
    if (port?.intencionCotizacion) port.intencionCotizacion(row.id, kind);
    else pick(row.id);
  };
  const izq: AccionGestos118[] = [];
  if (!row.booked) {
    izq.push({
      t: 'Compartir', ico: 'compartir', tono: 'verde',
      run: () => intencion('share'),
    });
  }
  const archivar: AccionGestos118 | null = port?.archivarCotizacion
    ? {
        t: row.archived === true ? 'Sacar del archivo' : 'Archivar',
        ico: row.archived === true ? 'sacar' : 'archivar',
        tono: 'tinta',
        run: () => {
          const vivo = port.archivarCotizacion;
          if (!vivo) return;
          void Promise.resolve(vivo(row.id, row.archived !== true)).then((ok) => {
            if (ok === false) anuncio(opts, 'No se pudo guardar el cambio de la cotización.');
            else anuncio(opts, row.archived === true ? 'Cotización devuelta a la lista.' : 'Cotización archivada.');
          }, () => anuncio(opts, 'No se pudo guardar el cambio de la cotización.'));
        },
      }
    : null;
  if (row.booked) {
    const items: AccionGestos118[] = [];
    const openOrder = port?.abrirPedido;
    if (row.orderId && openOrder) {
      if (row.hasPayments === true) {
        items.push({
          t: 'Ver el comprobante', ico: 'comprobante',
          run: () => port?.abrirPedido?.(row.orderId!, true),
        });
      }
      items.push({
        t: 'Ver el pedido', ico: 'abrir',
        run: () => port?.abrirPedido?.(row.orderId!),
      });
    }
    if (archivar) items.push(archivar);
    return {
      izq,
      menu: {
        t: row.title,
        s: 'Ya es pedido',
        items,
      },
    };
  }
  const items: AccionGestos118[] = [
    { t: 'Abrir la cotización', ico: 'abrir', run: () => pick(row.id) },
    { t: 'Compartir por WhatsApp', ico: 'compartir', tono: 'verde', run: () => intencion('share') },
    { t: 'Copiar el mensaje', ico: 'copiar', run: () => intencion('copyMessage') },
  ];
  const puedeGuardar = port?.puedeGuardarRamo !== false
    && (row.status === undefined || row.status === 'borrador');
  if (puedeGuardar) {
    items.push({
      t: 'Guardar como ramo nuevo', ico: 'receta',
      run: () => intencion('saveModel'),
    });
  }
  if (archivar) items.push(archivar);
  if (port?.moverCotizacionAPapelera && row.archived !== true && opts.eliminar) {
    items.push({
      t: 'Eliminar', ico: 'cancelar', tono: 'rojo',
      run: () => opts.eliminar?.(row),
    });
  }
  return {
    izq,
    menu: {
      t: row.title,
      s: row.detail || 'Mis cotizaciones',
      items,
    },
  };
}

/** Pedido de Inicio: mismas acciones autorizadas que su dueño expone; si no hay puerto, solo abrir (control visible). */
export function accionesPedidoInicio118(
  row: HomeRow117,
  opts: OpcionesCotizacionInicio118,
): AccionesFilaInicio118 {
  const { port, abrir } = opts;
  const propias = port?.accionesPedido?.(row.id) ?? null;
  if (propias) {
    return {
      izq: propias.izq ? [...propias.izq] : [],
      menu: propias.menu ?? null,
    };
  }
  const openOrder = port?.abrirPedido;
  return {
    izq: [],
    menu: {
      t: row.title,
      s: [row.detail, row.badge, row.balance].filter((part): part is string => Boolean(part)).join(' · ') || 'Pedido',
      items: [
        {
          t: 'Ver el pedido', ico: 'abrir',
          run: () => {
            if (openOrder) openOrder(row.id);
            else abrir({ kind: 'order', id: row.id });
          },
        },
      ],
    },
  };
}

/** Catálogo desde Cotizar: sin bandeja, mismo menú canónico Cotizar/Favoritos de la tarjeta. */
export function menuCatalogoInicio118(meta: MetaCatalogoInicio118): MenuGestos118 {
  return {
    t: meta.titulo,
    s: meta.subtitulo,
    items: [
      { t: 'Cotizar este ramo', ico: 'receta', run: () => meta.cotizar() },
      {
        t: meta.esFavorito ? 'Quitar de Favoritos' : 'Añadir a Favoritos',
        ico: 'favorito', tono: 'oro',
        run: () => meta.favorito(),
      },
    ],
  };
}

type FeedInicio118 = HomeData117['feed'];

/** Busca la fila exacta por tipo e id dentro del feed vigente de Inicio. */
export function filaInicio118(feed: FeedInicio118, tipo: 'quote' | 'order', id: string): HomeRow117 | null {
  if (!id) return null;
  const listas: readonly HomeRow117[] = tipo === 'quote'
    ? [...feed.drafts, ...feed.waiting, ...feed.review]
    : feed.today;
  return listas.find((row) => row.id === id) ?? null;
}

export type OpcionesHookInicio118 = {
  data: HomeData117;
  onOpen: HomeOpen117;
  port?: GestosInicioPort118;
  eliminarCotizacion?: EliminarCotizacionInicio118;
};

/** Registra una sola vez las filas reales de Inicio; el motor y su host protegido siguen siendo únicos. */
export function useGestosInicio118(opts: OpcionesHookInicio118): void {
  const latest = {
    data: opts.data,
    onOpen: opts.onOpen,
    port: opts.port,
    eliminarCotizacion: opts.eliminarCotizacion,
  };
  const ref = useRefLatest118(latest);
  useEffect(() => {
    if (!hayDomGestos118()) return;
    const attr = (el: HTMLElement, name: string): string => el.getAttribute(name) ?? '';
    const quoteSpec: FilaGestos118 = {
      id: 'inicio-cotizaciones-118',
      sel: '[data-gestos-inicio-fila="quote"]',
      puede: (el) => !!filaInicio118(ref.current.data.feed, 'quote', attr(el, 'data-gestos-inicio-id')),
      izq: (el) => {
        const row = filaInicio118(ref.current.data.feed, 'quote', attr(el, 'data-gestos-inicio-id'));
        if (!row) return [];
        return accionesCotizacionInicio118(row, {
          port: ref.current.port,
          abrir: ref.current.onOpen,
          eliminar: ref.current.eliminarCotizacion,
        }).izq;
      },
      menu: (el) => {
        const row = filaInicio118(ref.current.data.feed, 'quote', attr(el, 'data-gestos-inicio-id'));
        if (!row) return null;
        return accionesCotizacionInicio118(row, {
          port: ref.current.port,
          abrir: ref.current.onOpen,
          eliminar: ref.current.eliminarCotizacion,
        }).menu;
      },
    };
    const orderSpec: FilaGestos118 = {
      id: 'inicio-pedidos-118',
      sel: '[data-gestos-inicio-fila="order"]',
      puede: (el) => !!filaInicio118(ref.current.data.feed, 'order', attr(el, 'data-gestos-inicio-id')),
      izq: (el) => {
        const row = filaInicio118(ref.current.data.feed, 'order', attr(el, 'data-gestos-inicio-id'));
        if (!row) return [];
        return accionesPedidoInicio118(row, {
          port: ref.current.port,
          abrir: ref.current.onOpen,
        }).izq;
      },
      menu: (el) => {
        const row = filaInicio118(ref.current.data.feed, 'order', attr(el, 'data-gestos-inicio-id'));
        if (!row) return null;
        return accionesPedidoInicio118(row, {
          port: ref.current.port,
          abrir: ref.current.onOpen,
        }).menu;
      },
    };
    const bajas = [registrarFilaGestos118(quoteSpec), registrarFilaGestos118(orderSpec)];
    return () => { for (const baja of bajas) baja(); };
  }, []);
}

/** Registra una sola vez las tarjetas reales del catálogo desde Cotizar; lee metadatos frescos por fila. */
export function useGestosCatalogoCotizar118(
  metaRef: { current: ReadonlyMap<string, MetaCatalogoInicio118> },
): void {
  useEffect(() => {
    if (!hayDomGestos118()) return;
    const metaDe = (el: HTMLElement): MetaCatalogoInicio118 | null => {
      const key = el.getAttribute('data-gestos-cotizar-ramo') ?? '';
      if (!key) return null;
      return metaRef.current.get(key) ?? null;
    };
    const spec: FilaGestos118 = {
      id: 'cotizar-catalogo-ramo-118',
      sel: '[data-gestos-cotizar-ramo]',
      puede: (el) => !!metaDe(el),
      menu: (el) => {
        const meta = metaDe(el);
        return meta ? menuCatalogoInicio118(meta) : null;
      },
    };
    return registrarFilaGestos118(spec);
  }, [metaRef]);
}
