import { describe, expect, it, vi } from 'vitest';
import type { AccionGestos118 } from './gestosWeb118';
import {
  crearSpecClientes118,
  crearSpecCotizacionFicha118,
  crearSpecMateriales118,
  crearSpecPedidoFicha118,
  crearSpecRamoAdmin118,
  type ClienteFila118,
  type InsumoFila118,
  type PedidoFicha118,
  type RamoCatalogoFila118,
} from './gestosFilas118';

type FakeEl = HTMLElement & { disabled?: boolean };

function el(attrs: Record<string, string> = {}, disabled = false): FakeEl {
  return {
    disabled,
    getAttribute: (name: string) => (Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name]! : null),
    hasAttribute: (name: string) => Object.prototype.hasOwnProperty.call(attrs, name),
  } as unknown as FakeEl;
}

const labels = (items: readonly AccionGestos118[] | undefined): string[] => (items ?? []).map((item) => item.t);

describe('gestosFilas118 · Clientes', () => {
  const cliente: ClienteFila118 = { id: 'c1', name: 'Clienta Ficticia', phone: '55 0000 0142', channel: 'WhatsApp' };
  const row = el({ 'data-testid': 'client-row', 'data-client-id': 'c1' });

  it('arma el menú de actionsFor y la bandeja por ancho sin ejecutar al construir', () => {
    const abrirFicha = vi.fn();
    const editarFicha = vi.fn();
    const cotizar = vi.fn();
    const contactar = vi.fn();
    const moverPapelera = vi.fn();
    let width = 390;
    const spec = crearSpecClientes118({
      clienteDe: (node) => node.getAttribute('data-client-id') === 'c1' ? cliente : null,
      puede: () => true,
      abrirFicha,
      editarFicha,
      cotizar,
      contactar,
      verHistorial: abrirFicha,
      moverPapelera,
      ancho: () => width,
    });

    expect(spec.id).toBe('clientes-taller-118');
    expect(spec.sel).toBe('[data-testid="client-row"]');
    expect(spec.puede?.(row)).toBe(true);
    const menu = spec.menu?.(row);
    expect(menu?.t).toBe('Clienta Ficticia');
    expect(menu?.s).toBe('55 0000 0142 · WhatsApp');
    expect(labels(menu?.items)).toEqual(['Cotizar', 'Editar ficha', 'Contactar', 'Ver historial', 'Mover a la papelera']);
    expect(labels(spec.izq?.(row))).toEqual(['Editar ficha']);
    width = 1280;
    expect(labels(spec.izq?.(row))).toEqual(['Cotizar', 'Editar ficha']);
    expect(abrirFicha).not.toHaveBeenCalled();
    expect(editarFicha).not.toHaveBeenCalled();
    expect(cotizar).not.toHaveBeenCalled();
    expect(contactar).not.toHaveBeenCalled();
    expect(moverPapelera).not.toHaveBeenCalled();

    for (const item of menu!.items) item.run(row);
    expect(cotizar).toHaveBeenCalledWith(cliente);
    expect(editarFicha).toHaveBeenCalledWith(cliente);
    expect(contactar).toHaveBeenCalledWith(cliente);
    expect(abrirFicha).toHaveBeenCalledWith(cliente);
    expect(moverPapelera).toHaveBeenCalledWith(cliente);
  });

  it('respeta guardas vivas, fila deshabilitada y ausencia de entidad', () => {
    let papelera = true;
    const spec = crearSpecClientes118({
      clienteDe: (node) => node.getAttribute('data-client-id') === 'c1' ? cliente : null,
      puede: () => true,
      abrirFicha: vi.fn(),
      editarFicha: vi.fn(),
      puedeEditar: () => false,
      contactar: vi.fn(),
      moverPapelera: vi.fn(),
      puedePapelera: () => papelera,
      ancho: () => 390,
    });
    const menu = spec.menu?.(row);
    expect(labels(menu?.items)).toEqual(['Contactar', 'Ver historial', 'Mover a la papelera']);
    const papeleraItem = menu!.items.find((item) => item.t === 'Mover a la papelera')!;
    expect(papeleraItem.puede?.(row)).toBe(true);
    papelera = false;
    expect(papeleraItem.puede?.(row)).toBe(false);
    expect(labels(spec.izq?.(row))).toEqual(['Contactar']);

    expect(spec.menu?.(el({ 'data-client-id': 'otra' }))).toBeNull();
    expect(spec.puede?.(el({ 'data-client-id': 'c1' }, true))).toBe(false);
    expect(spec.menu?.(el({ 'data-client-id': 'c1' }, true))).toBeNull();

    const sinAcciones = crearSpecClientes118({
      clienteDe: () => cliente,
      puede: () => false,
      abrirFicha: vi.fn(),
      editarFicha: vi.fn(),
    });
    expect(sinAcciones.puede?.(row)).toBe(false);
    expect(sinAcciones.menu?.(row)).toBeNull();
  });
});

describe('gestosFilas118 · Flores e insumos', () => {
  const insumo: InsumoFila118 = { id: 'm1', name: 'Rosa ficticia', presentationId: 'p-grande' };
  const row = el({ 'data-testid': 'stock-row', 'data-material-id': 'm1', 'data-presentation-id': 'p-grande' });

  it('edita con la presentación de la fila, abre compras y mueve con el mismo puerto', () => {
    const editar = vi.fn();
    const verCompras = vi.fn();
    const moverPapelera = vi.fn();
    const spec = crearSpecMateriales118({
      materialDe: (node) => node.getAttribute('data-material-id') === 'm1'
        ? { ...insumo, presentationId: node.getAttribute('data-presentation-id') }
        : null,
      puede: () => true,
      editar,
      verCompras,
      moverPapelera,
      resumen: () => 'Precio de lista',
    });
    expect(spec.id).toBe('materiales-taller-118');
    expect(spec.sel).toBe('[data-testid="stock-row"]');
    const menu = spec.menu?.(row);
    expect(menu?.t).toBe('Rosa ficticia');
    expect(menu?.s).toBe('Precio de lista');
    expect(labels(menu?.items)).toEqual(['Editar insumo', 'Ver compras', 'Mover a la papelera']);
    expect(labels(spec.izq?.(row))).toEqual(['Editar insumo']);
    for (const item of menu!.items) item.run(row);
    expect(editar).toHaveBeenCalledWith(insumo);
    expect(verCompras).toHaveBeenCalledTimes(1);
    expect(moverPapelera).toHaveBeenCalledWith(insumo);
  });

  it('ofrece Ramos que lo usan en el menú y Usado en en la bandeja ancha, con guardas', () => {
    let papelera = false;
    let ancho = 390;
    const usadoEn = vi.fn();
    const spec = crearSpecMateriales118({
      materialDe: (node) => node.getAttribute('data-material-id') === 'm1' ? insumo : null,
      puede: () => true,
      editar: vi.fn(),
      usadoEn,
      verCompras: vi.fn(),
      moverPapelera: vi.fn(),
      puedePapelera: () => papelera,
      ancho: () => ancho,
    });
    const menu = spec.menu?.(row);
    expect(labels(menu?.items)).toEqual(['Editar insumo', 'Ramos que lo usan', 'Ver compras']);
    expect(labels(spec.izq?.(row))).toEqual(['Editar insumo']);
    ancho = 1280;
    expect(labels(spec.izq?.(row))).toEqual(['Usado en', 'Editar insumo']);
    const usadoItem = menu!.items.find((item) => item.t === 'Ramos que lo usan')!;
    usadoItem.run(row);
    expect(usadoEn).toHaveBeenCalledWith(insumo, row);
    papelera = true;
    expect(labels(spec.menu?.(row)?.items)).toEqual(['Editar insumo', 'Ramos que lo usan', 'Ver compras', 'Mover a la papelera']);
    expect(spec.puede?.(el({ 'data-material-id': 'm1' }, true))).toBe(false);
    expect(spec.menu?.(el({ 'data-material-id': 'otro' }))).toBeNull();
  });
});

describe('gestosFilas118 · Ficha de cliente', () => {
  const pedido: PedidoFicha118 = { id: 'o1', titulo: 'Ramo ficticio', resumen: 'D1-0001 · Apartado' };
  const row = el({ 'data-testid': 'client-order-row', 'data-order-id': 'o1' });

  it('solo registra la fila de pedido que es botón y ofrece Ver pedido', () => {
    const abrirPedido = vi.fn();
    const spec = crearSpecPedidoFicha118({
      pedidoDe: (node) => node.getAttribute('data-order-id') === 'o1' ? pedido : null,
      puede: () => true,
      abrirPedido,
    });
    expect(spec.id).toBe('ficha-pedidos-taller-118');
    expect(spec.sel).toBe('button[data-testid="client-order-row"]');
    expect(spec.puede?.(row)).toBe(true);
    const menu = spec.menu?.(row);
    expect(menu?.t).toBe('Ramo ficticio');
    expect(menu?.s).toBe('D1-0001 · Apartado');
    expect(labels(menu?.items)).toEqual(['Ver pedido']);
    expect(labels(spec.izq?.(row))).toEqual(['Ver pedido']);
    menu!.items[0]!.run(row);
    expect(abrirPedido).toHaveBeenCalledWith(pedido);
    expect(spec.menu?.(el({ 'data-order-id': 'otro' }))).toBeNull();
    expect(spec.puede?.(el({ 'data-order-id': 'o1' }, true))).toBe(false);
  });

  it('registra solo la fila de cotización que es botón con el puerto único', () => {
    const cotizacion: PedidoFicha118 = { id: 'q1', titulo: 'Cotización ficticia', resumen: '20 dic · Enviada' };
    const rowQuote = el({ 'data-testid': 'client-quote-row', 'data-quote-id': 'q1' });
    const abrirCotizacion = vi.fn();
    const spec = crearSpecCotizacionFicha118({
      cotizacionDe: (node) => node.getAttribute('data-quote-id') === 'q1' ? cotizacion : null,
      puede: () => true,
      abrirCotizacion,
    });
    expect(spec.id).toBe('ficha-cotizaciones-taller-118');
    expect(spec.sel).toBe('button[data-testid="client-quote-row"]');
    const menu = spec.menu?.(rowQuote);
    expect(menu?.t).toBe('Cotización ficticia');
    expect(labels(menu?.items)).toEqual(['Ver cotización']);
    menu!.items[0]!.run(rowQuote);
    expect(abrirCotizacion).toHaveBeenCalledWith(cotizacion);
    expect(spec.puede?.(el({ 'data-quote-id': 'q1' }, true))).toBe(false);
    expect(spec.menu?.(el({ 'data-quote-id': 'otro' }))).toBeNull();
  });
});

describe('gestosFilas118 · Administrar ramos', () => {
  const ramo: RamoCatalogoFila118 = { id: 'r1', name: 'Ramo ficticio', favorite: false };
  const row = el({ 'data-gestos-catalogo': 'r1' });

  it('lista las acciones de model del canon con sus guardas y sin deslizar tarjetas', () => {
    const cotizar = vi.fn();
    const editar = vi.fn();
    const verReceta = vi.fn();
    const favorito = vi.fn();
    const verEnPagina = vi.fn();
    const moverPapelera = vi.fn();
    let favoritoDisponible = true;
    let puedeEditar = true;
    const spec = crearSpecRamoAdmin118({
      ramoDe: (node) => node.getAttribute('data-gestos-catalogo') === 'r1' ? ramo : null,
      puede: () => true,
      cotizar,
      editar,
      puedeEditar: () => puedeEditar,
      verReceta,
      favorito,
      puedeFavorito: () => favoritoDisponible,
      verEnPagina,
      moverPapelera,
    });
    expect(spec.id).toBe('catalogo-ramos-taller-118');
    expect(spec.sel).toBe('[data-gestos-catalogo]');
    expect(spec.izq).toBeUndefined();
    expect(spec.puede?.(row)).toBe(true);
    const menu = spec.menu?.(row);
    expect(menu?.t).toBe('Ramo ficticio');
    expect(labels(menu?.items)).toEqual([
      'Cotizar este ramo', 'Editar ramo', 'Ver receta', 'Añadir a Favoritos', 'Ver en Mi página', 'Mover a la papelera',
    ]);
    for (const item of menu!.items) item.run(row);
    expect(cotizar).toHaveBeenCalledWith({ id: 'r1', name: 'Ramo ficticio', favorite: false });
    expect(editar).toHaveBeenCalled();
    expect(verReceta).toHaveBeenCalled();
    expect(favorito).toHaveBeenCalledWith(row, ramo);
    expect(verEnPagina).toHaveBeenCalled();
    expect(moverPapelera).toHaveBeenCalled();

    favoritoDisponible = false;
    puedeEditar = false;
    expect(labels(spec.menu?.(row)?.items)).toEqual([
      'Cotizar este ramo', 'Ver receta', 'Ver en Mi página', 'Mover a la papelera',
    ]);
    expect(labels(crearSpecRamoAdmin118({
      ramoDe: () => ({ ...ramo, favorite: true }),
      puede: () => true,
      verReceta: vi.fn(),
      favorito: vi.fn(),
    }).menu?.(row)?.items)).toEqual(['Ver receta', 'Quitar de Favoritos']);
    expect(spec.menu?.(el({ 'data-gestos-catalogo': 'otro' }))).toBeNull();
    expect(spec.puede?.(el({ 'data-gestos-catalogo': 'r1' }, true))).toBe(false);
  });
});
