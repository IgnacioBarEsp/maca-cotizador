import { describe, expect, it, vi } from 'vitest';
import {
  accionesCotizacionInicio118,
  accionesPedidoInicio118,
  filaInicio118,
  menuCatalogoInicio118,
  type GestosInicioPort118,
  type MetaCatalogoInicio118,
} from './gestosInicio118';
import type { HomeData117, HomeRow117 } from './quoteHome117';

const quote: HomeRow117 = {
  id: 'q-1',
  title: 'Ramo ficticio',
  detail: 'Clienta ficticia',
  status: 'borrador',
};
const booked: HomeRow117 = {
  id: 'q-2',
  title: 'Ramo apartado',
  detail: 'Otra clienta',
  booked: true,
  orderId: 'o-2',
  hasPayments: true,
  status: 'aceptada',
};
const order: HomeRow117 = { id: 'o-1', title: 'Pedido ficticio', detail: 'Hoy', balance: '$100' };

function port(overrides: Partial<GestosInicioPort118> = {}): GestosInicioPort118 {
  return {
    abrirCotizacion: vi.fn(),
    archivarCotizacion: vi.fn(async () => true),
    moverCotizacionAPapelera: vi.fn(async () => 'op-1'),
    deshacerMoverCotizacion: vi.fn(async () => true),
    puedeGuardarRamo: true,
    abrirPedido: vi.fn(),
    ...overrides,
  };
}

describe('gestosInicio118 · cotizaciones de Inicio', () => {
  it('arma bandeja solo Compartir y menú canónico con acciones exactas de la fila', async () => {
    const p = port();
    const abrir = vi.fn();
    const eliminar = vi.fn();
    const anunciar = vi.fn();
    const result = accionesCotizacionInicio118(quote, { port: p, abrir, eliminar, anunciar });
    expect(result.izq.map((a) => a.t)).toEqual(['Compartir']);
    expect(result.menu?.t).toBe('Ramo ficticio');
    expect(result.menu?.s).toBe('Clienta ficticia');
    expect(result.menu?.items.map((a) => a.t)).toEqual([
      'Abrir la cotización',
      'Compartir por WhatsApp',
      'Copiar el mensaje',
      'Guardar como ramo nuevo',
      'Archivar',
      'Eliminar',
    ]);
    const items = result.menu!.items;
    items.find((a) => a.t === 'Abrir la cotización')!.run({} as HTMLElement);
    expect(p.abrirCotizacion).toHaveBeenCalledWith('q-1');
    expect(abrir).not.toHaveBeenCalled();
    const archivar = items.find((a) => a.t === 'Archivar')!;
    archivar.run({} as HTMLElement);
    await Promise.resolve();
    expect(p.archivarCotizacion).toHaveBeenCalledWith('q-1', true);
    expect(anunciar).toHaveBeenCalledWith('Cotización archivada.');
    items.find((a) => a.t === 'Eliminar')!.run({} as HTMLElement);
    expect(eliminar).toHaveBeenCalledWith(quote);
  });

  it('oculta guardar sin permiso o fuera de borrador, y archivar/eliminar sin puerto autorizado', () => {
    const sinGuardar = accionesCotizacionInicio118({ ...quote }, { port: port({ puedeGuardarRamo: false }), abrir: vi.fn() });
    expect(sinGuardar.menu?.items.some((a) => a.t === 'Guardar como ramo nuevo')).toBe(false);
    const enviada = accionesCotizacionInicio118({ ...quote, status: 'enviada' }, { port: port(), abrir: vi.fn() });
    expect(enviada.menu?.items.some((a) => a.t === 'Guardar como ramo nuevo')).toBe(false);
    const minimo = accionesCotizacionInicio118(quote, { port: {}, abrir: vi.fn() });
    expect(minimo.menu?.items.some((a) => a.t === 'Archivar')).toBe(false);
    expect(minimo.menu?.items.some((a) => a.t === 'Eliminar')).toBe(false);
    expect(minimo.menu?.items.some((a) => a.t === 'Abrir la cotización')).toBe(true);
  });

  it('en fila convertida solo permite ver pedido/comprobante y archivar/sacar', () => {
    const p = port();
    const eliminar = vi.fn();
    const result = accionesCotizacionInicio118(booked, { port: p, abrir: vi.fn(), eliminar });
    expect(result.izq).toEqual([]);
    expect(result.menu?.s).toBe('Ya es pedido');
    expect(result.menu?.items.map((a) => a.t)).toEqual(['Ver el comprobante', 'Ver el pedido', 'Archivar']);
    const items = result.menu!.items;
    items[0]!.run({} as HTMLElement);
    items[1]!.run({} as HTMLElement);
    expect(p.abrirPedido).toHaveBeenNthCalledWith(1, 'o-2', true);
    expect(p.abrirPedido).toHaveBeenNthCalledWith(2, 'o-2');
    expect(eliminar).not.toHaveBeenCalled();
    const archived = accionesCotizacionInicio118({ ...booked, archived: true, hasPayments: false }, { port: p, abrir: vi.fn() });
    expect(archived.menu?.items.map((a) => a.t)).toEqual(['Ver el pedido', 'Sacar del archivo']);
    const sinPedido = accionesCotizacionInicio118(booked, { port: { ...p, abrirPedido: undefined }, abrir: vi.fn() });
    expect(sinPedido.menu?.items.map((a) => a.t)).toEqual(['Archivar']);
  });

  it('no mezcla entidades: cada fila ejecuta su propio id', () => {
    const p = port();
    const a = accionesCotizacionInicio118({ ...quote, id: 'q-a' }, { port: p, abrir: vi.fn() });
    const b = accionesCotizacionInicio118({ ...quote, id: 'q-b' }, { port: p, abrir: vi.fn() });
    b.menu!.items.find((item) => item.t === 'Abrir la cotización')!.run({} as HTMLElement);
    a.menu!.items.find((item) => item.t === 'Archivar')!.run({} as HTMLElement);
    expect(p.abrirCotizacion).toHaveBeenCalledWith('q-b');
    expect(p.abrirCotizacion).toHaveBeenCalledTimes(1);
    expect(p.archivarCotizacion).toHaveBeenCalledWith('q-a', true);
  });
});

describe('gestosInicio118 · pedidos y catálogo', () => {
  it('delega pedidos en el puerto autorizado y sin puerto solo abre el pedido visible', () => {
    const menu = { t: 'Pedido o-1', items: [{ t: 'Cobrar', run: vi.fn() }] };
    const izq = [{ t: 'Cobrar', run: vi.fn() }];
    const accionesPedido = vi.fn(() => ({ menu, izq }));
    const p = port({ accionesPedido });
    const custom = accionesPedidoInicio118(order, { port: p, abrir: vi.fn() });
    expect(accionesPedido).toHaveBeenCalledWith('o-1');
    expect(custom.izq.map((a) => a.t)).toEqual(['Cobrar']);
    expect(custom.menu?.t).toBe('Pedido o-1');

    const abrir = vi.fn();
    const fallback = accionesPedidoInicio118(order, { port: {}, abrir });
    expect(fallback.izq).toEqual([]);
    expect(fallback.menu?.items.map((a) => a.t)).toEqual(['Ver el pedido']);
    fallback.menu!.items[0]!.run({} as HTMLElement);
    expect(abrir).toHaveBeenCalledWith({ kind: 'order', id: 'o-1' });
  });

  it('menú de tarjeta Cotizar: Cotizar este ramo y Favoritos alterna sin bandeja', () => {
    const cotizar = vi.fn();
    const favorito = vi.fn();
    const meta: MetaCatalogoInicio118 = {
      titulo: 'Aurora',
      subtitulo: '$320',
      esFavorito: false,
      cotizar,
      favorito,
    };
    const menu = menuCatalogoInicio118(meta);
    expect(menu.t).toBe('Aurora');
    expect(menu.s).toBe('$320');
    expect(menu.items.map((a) => a.t)).toEqual(['Cotizar este ramo', 'Añadir a Favoritos']);
    menu.items[0]!.run({} as HTMLElement);
    menu.items[1]!.run({} as HTMLElement);
    expect(cotizar).toHaveBeenCalledTimes(1);
    expect(favorito).toHaveBeenCalledTimes(1);
    const quitar = menuCatalogoInicio118({ ...meta, esFavorito: true });
    expect(quitar.items[1]!.t).toBe('Quitar de Favoritos');
  });

  it('busca la fila exacta por tipo e id dentro del feed', () => {
    const data = {
      feed: { today: [order], drafts: [quote], waiting: [booked], review: [], pending: 0 },
    } as unknown as HomeData117;
    expect(filaInicio118(data.feed, 'quote', 'q-1')).toBe(quote);
    expect(filaInicio118(data.feed, 'quote', 'q-2')).toBe(booked);
    expect(filaInicio118(data.feed, 'order', 'o-1')).toBe(order);
    expect(filaInicio118(data.feed, 'order', 'q-1')).toBeNull();
    expect(filaInicio118(data.feed, 'quote', 'o-1')).toBeNull();
  });
});
