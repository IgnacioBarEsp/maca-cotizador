// Adaptadores de filas del taller v1.18 (#657) sobre el motor único.
// Solo declaran acciones que ya existen como control visible o callback público de cada pantalla;
// no escriben dominio ni escuchan eventos por su cuenta.
import type { AccionGestos118, FilaGestos118 } from './gestosWeb118';

type FilaConId = { id: string };

const estaDeshabilitado = (el: HTMLElement): boolean => {
  const boton = el as HTMLElement & { disabled?: boolean };
  return boton.disabled === true
    || el.getAttribute('aria-disabled') === 'true'
    || el.hasAttribute('disabled');
};

const anchoVentana = (): number => {
  try {
    return typeof window !== 'undefined' && typeof window.innerWidth === 'number' ? window.innerWidth : 0;
  } catch {
    return 0;
  }
};

const textoInfo = (partes: readonly (string | null | undefined)[]): string =>
  partes.filter((parte): parte is string => typeof parte === 'string' && parte.trim() !== '').join(' · ');

export type ClienteFila118 = FilaConId & {
  name: string;
  phone?: string | null;
  channel?: string | null;
};

export type ClientesOpciones118 = {
  clienteDe: (el: HTMLElement) => ClienteFila118 | null;
  puede: () => boolean;
  abrirFicha: (cliente: ClienteFila118) => void;
  editarFicha: (cliente: ClienteFila118) => void;
  puedeEditar?: () => boolean;
  cotizar?: (cliente: ClienteFila118) => void;
  puedeCotizar?: () => boolean;
  contactar?: (cliente: ClienteFila118) => void;
  puedeContactar?: () => boolean;
  verHistorial?: (cliente: ClienteFila118) => void;
  moverPapelera?: (cliente: ClienteFila118) => void;
  puedePapelera?: () => boolean;
  ancho?: () => number;
};

type AccionClave118 = { clave: string; accion: AccionGestos118 };

function accionesCliente118(
  el: HTMLElement,
  cliente: ClienteFila118,
  opciones: ClientesOpciones118,
): AccionClave118[] {
  const basePuede = (): boolean => opciones.puede()
    && !estaDeshabilitado(el)
    && !!opciones.clienteDe(el);
  const actual = (): ClienteFila118 => opciones.clienteDe(el) ?? cliente;
  const salida: AccionClave118[] = [];

  if (opciones.cotizar && (opciones.puedeCotizar?.() ?? true)) {
    salida.push({
      clave: 'cotizar',
      accion: {
        t: 'Cotizar',
        ico: 'receta',
        tono: 'verde',
        puede: () => basePuede() && (opciones.puedeCotizar?.() ?? true),
        run: () => { opciones.cotizar!(actual()); },
      },
    });
  }
  if (opciones.puedeEditar?.() ?? true) {
    salida.push({
      clave: 'editar',
      accion: {
        t: 'Editar ficha',
        ico: 'editar',
        puede: () => basePuede() && (opciones.puedeEditar?.() ?? true),
        run: () => { opciones.editarFicha(actual()); },
      },
    });
  }
  if (opciones.contactar && (opciones.puedeContactar?.() ?? true)) {
    salida.push({
      clave: 'contactar',
      accion: {
        t: 'Contactar',
        ico: 'compartir',
        puede: () => basePuede() && (opciones.puedeContactar?.() ?? true),
        run: () => { opciones.contactar!(actual()); },
      },
    });
  }
  salida.push({
    clave: 'historial',
    accion: {
      t: 'Ver historial',
      ico: 'abrir',
      puede: () => basePuede(),
      run: () => { (opciones.verHistorial ?? opciones.abrirFicha)(actual()); },
    },
  });
  if (opciones.moverPapelera && (opciones.puedePapelera?.() ?? true)) {
    salida.push({
      clave: 'papelera',
      accion: {
        t: 'Mover a la papelera',
        ico: 'sacar',
        tono: 'rojo',
        puede: () => basePuede() && (opciones.puedePapelera?.() ?? true),
        run: () => { opciones.moverPapelera!(actual()); },
      },
    });
  }
  return salida;
}

export function crearSpecClientes118(opciones: ClientesOpciones118): FilaGestos118 {
  const accionesDe = (el: HTMLElement): AccionClave118[] => {
    if (!opciones.puede() || estaDeshabilitado(el)) return [];
    const cliente = opciones.clienteDe(el);
    if (!cliente) return [];
    return accionesCliente118(el, cliente, opciones);
  };
  return {
    id: 'clientes-taller-118',
    sel: '[data-testid="client-row"]',
    puede: (el) => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.clienteDe(el)
      && accionesDe(el).length > 0,
    izq: (el) => {
      const acciones = accionesDe(el);
      if (acciones.length === 0) return [];
      const porClave = new Map(acciones.map(({ clave, accion }) => [clave, accion]));
      const salida: AccionGestos118[] = [];
      const ancho = (opciones.ancho ?? anchoVentana)();
      if (ancho > 560) {
        const cotizar = porClave.get('cotizar');
        if (cotizar) salida.push(cotizar);
      }
      const principal = porClave.get('editar') ?? porClave.get('contactar');
      if (principal) salida.push(principal);
      return salida;
    },
    menu: (el) => {
      const cliente = opciones.clienteDe(el);
      if (!cliente) return null;
      const items = accionesDe(el).map(({ accion }) => accion);
      if (items.length === 0) return null;
      return {
        t: cliente.name,
        s: textoInfo([cliente.phone, cliente.channel]),
        items,
      };
    },
  };
}

export type InsumoFila118 = FilaConId & {
  name: string;
  presentationId?: string | null;
};

export type MaterialesOpciones118 = {
  materialDe: (el: HTMLElement) => InsumoFila118 | null;
  puede: () => boolean;
  editar: (insumo: InsumoFila118) => void;
  verCompras?: () => void;
  usadoEn?: (insumo: InsumoFila118, origen: HTMLElement) => void;
  puedeUsadoEn?: () => boolean;
  moverPapelera?: (insumo: InsumoFila118) => void;
  puedePapelera?: () => boolean;
  resumen?: (insumo: InsumoFila118) => string;
  ancho?: () => number;
};

function accionesMaterial118(
  el: HTMLElement,
  insumo: InsumoFila118,
  opciones: MaterialesOpciones118,
): AccionClave118[] {
  const basePuede = (): boolean => opciones.puede()
    && !estaDeshabilitado(el)
    && !!opciones.materialDe(el);
  const actual = (): InsumoFila118 => opciones.materialDe(el) ?? insumo;
  const salida: AccionClave118[] = [{
    clave: 'editar',
    accion: {
      t: 'Editar insumo',
      ico: 'editar',
      puede: basePuede,
      run: () => { opciones.editar(actual()); },
    },
  }];
  if (opciones.usadoEn && (opciones.puedeUsadoEn?.() ?? true)) {
    salida.push({
      clave: 'usadoEn',
      accion: {
        t: 'Ramos que lo usan',
        ico: 'receta',
        puede: () => basePuede() && (opciones.puedeUsadoEn?.() ?? true),
        run: (origen) => { opciones.usadoEn!(actual(), origen); },
      },
    });
  }
  if (opciones.verCompras) {
    salida.push({
      clave: 'compras',
      accion: {
        t: 'Ver compras',
        ico: 'abrir',
        puede: basePuede,
        run: () => { opciones.verCompras!(); },
      },
    });
  }
  if (opciones.moverPapelera && (opciones.puedePapelera?.() ?? true)) {
    salida.push({
      clave: 'papelera',
      accion: {
        t: 'Mover a la papelera',
        ico: 'sacar',
        tono: 'rojo',
        puede: () => basePuede() && (opciones.puedePapelera?.() ?? true),
        run: () => { opciones.moverPapelera!(actual()); },
      },
    });
  }
  return salida;
}

export function crearSpecMateriales118(opciones: MaterialesOpciones118): FilaGestos118 {
  const accionesDe = (el: HTMLElement): AccionClave118[] => {
    if (!opciones.puede() || estaDeshabilitado(el)) return [];
    const insumo = opciones.materialDe(el);
    if (!insumo) return [];
    return accionesMaterial118(el, insumo, opciones);
  };
  return {
    id: 'materiales-taller-118',
    sel: '[data-testid="stock-row"]',
    puede: (el) => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.materialDe(el)
      && accionesDe(el).length > 0,
    izq: (el) => {
      const acciones = accionesDe(el);
      const salida: AccionGestos118[] = [];
      const ancho = (opciones.ancho ?? anchoVentana)();
      if (ancho > 560) {
        const usadoEn = acciones.find(({ clave }) => clave === 'usadoEn')?.accion;
        if (usadoEn) salida.push({ ...usadoEn, t: 'Usado en' });
      }
      const editar = acciones.find(({ clave }) => clave === 'editar')?.accion;
      if (editar) salida.push(editar);
      return salida;
    },
    menu: (el) => {
      const insumo = opciones.materialDe(el);
      if (!insumo) return null;
      const items = accionesDe(el).map(({ accion }) => accion);
      if (items.length === 0) return null;
      return {
        t: insumo.name,
        s: opciones.resumen?.(insumo) ?? '',
        items,
      };
    },
  };
}

export type PedidoFicha118 = FilaConId & {
  titulo: string;
  resumen?: string;
};

export type PedidoFichaOpciones118 = {
  pedidoDe: (el: HTMLElement) => PedidoFicha118 | null;
  puede: () => boolean;
  abrirPedido: (pedido: PedidoFicha118) => void;
};

export type CotizacionFichaOpciones118 = {
  cotizacionDe: (el: HTMLElement) => PedidoFicha118 | null;
  puede: () => boolean;
  abrirCotizacion: (cotizacion: PedidoFicha118) => void;
};

export function crearSpecPedidoFicha118(opciones: PedidoFichaOpciones118): FilaGestos118 {
  const accion = (el: HTMLElement, pedido: PedidoFicha118): AccionGestos118 => ({
    t: 'Ver pedido',
    ico: 'abrir',
    tono: 'verde',
    puede: () => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.pedidoDe(el),
    run: () => {
      const actual = opciones.pedidoDe(el) ?? pedido;
      opciones.abrirPedido(actual);
    },
  });
  const accionesDe = (el: HTMLElement): AccionGestos118[] => {
    if (!opciones.puede() || estaDeshabilitado(el)) return [];
    const pedido = opciones.pedidoDe(el);
    return pedido ? [accion(el, pedido)] : [];
  };
  return {
    id: 'ficha-pedidos-taller-118',
    sel: 'button[data-testid="client-order-row"]',
    puede: (el) => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.pedidoDe(el),
    izq: (el) => accionesDe(el),
    menu: (el) => {
      const pedido = opciones.pedidoDe(el);
      const items = accionesDe(el);
      if (!pedido || items.length === 0) return null;
      return { t: pedido.titulo, s: pedido.resumen ?? '', items };
    },
  };
}

export function crearSpecCotizacionFicha118(opciones: CotizacionFichaOpciones118): FilaGestos118 {
  const accion = (el: HTMLElement, cotizacion: PedidoFicha118): AccionGestos118 => ({
    t: 'Ver cotización',
    ico: 'receta',
    tono: 'verde',
    puede: () => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.cotizacionDe(el),
    run: () => {
      const actual = opciones.cotizacionDe(el) ?? cotizacion;
      opciones.abrirCotizacion(actual);
    },
  });
  const accionesDe = (el: HTMLElement): AccionGestos118[] => {
    if (!opciones.puede() || estaDeshabilitado(el)) return [];
    const cotizacion = opciones.cotizacionDe(el);
    return cotizacion ? [accion(el, cotizacion)] : [];
  };
  return {
    id: 'ficha-cotizaciones-taller-118',
    sel: 'button[data-testid="client-quote-row"]',
    puede: (el) => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.cotizacionDe(el),
    izq: (el) => accionesDe(el),
    menu: (el) => {
      const cotizacion = opciones.cotizacionDe(el);
      const items = accionesDe(el);
      if (!cotizacion || items.length === 0) return null;
      return { t: cotizacion.titulo, s: cotizacion.resumen ?? '', items };
    },
  };
}

export type RamoCatalogoFila118 = FilaConId & {
  name: string;
  favorite?: boolean;
};

export type RamoAdminOpciones118 = {
  ramoDe: (el: HTMLElement) => RamoCatalogoFila118 | null;
  puede: () => boolean;
  cotizar?: (ramo: RamoCatalogoFila118) => void;
  puedeCotizar?: (ramo: RamoCatalogoFila118) => boolean;
  editar?: (ramo: RamoCatalogoFila118) => void;
  puedeEditar?: () => boolean;
  verReceta?: (ramo: RamoCatalogoFila118) => void;
  favorito?: (el: HTMLElement, ramo: RamoCatalogoFila118) => void;
  puedeFavorito?: (el: HTMLElement) => boolean;
  verEnPagina?: (ramo: RamoCatalogoFila118) => void;
  puedePagina?: () => boolean;
  moverPapelera?: (ramo: RamoCatalogoFila118) => void;
  puedePapelera?: () => boolean;
};

function accionesRamoAdmin118(
  el: HTMLElement,
  ramo: RamoCatalogoFila118,
  opciones: RamoAdminOpciones118,
): AccionClave118[] {
  const basePuede = (): boolean => opciones.puede()
    && !estaDeshabilitado(el)
    && !!opciones.ramoDe(el);
  const actual = (): RamoCatalogoFila118 => opciones.ramoDe(el) ?? ramo;
  const salida: AccionClave118[] = [];

  if (opciones.cotizar && (opciones.puedeCotizar?.(ramo) ?? true)) {
    salida.push({
      clave: 'cotizar',
      accion: {
        t: 'Cotizar este ramo',
        ico: 'receta',
        puede: () => {
          const vigente = opciones.ramoDe(el);
          return basePuede() && !!vigente && (opciones.puedeCotizar?.(vigente) ?? true);
        },
        run: () => { opciones.cotizar!(actual()); },
      },
    });
  }
  if (opciones.editar && (opciones.puedeEditar?.() ?? true)) {
    salida.push({
      clave: 'editar',
      accion: {
        t: 'Editar ramo',
        ico: 'editar',
        puede: () => basePuede() && (opciones.puedeEditar?.() ?? true),
        run: () => { opciones.editar!(actual()); },
      },
    });
  }
  if (opciones.verReceta) {
    salida.push({
      clave: 'receta',
      accion: {
        t: 'Ver receta',
        ico: 'receta',
        puede: basePuede,
        run: () => { opciones.verReceta!(actual()); },
      },
    });
  }
  if (opciones.favorito && (opciones.puedeFavorito?.(el) ?? true)) {
    salida.push({
      clave: 'favorito',
      accion: {
        t: ramo.favorite === true ? 'Quitar de Favoritos' : 'Añadir a Favoritos',
        ico: 'favorito',
        tono: 'oro',
        puede: () => basePuede() && (opciones.puedeFavorito?.(el) ?? true),
        run: () => { opciones.favorito!(el, actual()); },
      },
    });
  }
  if (opciones.verEnPagina && (opciones.puedePagina?.() ?? true)) {
    salida.push({
      clave: 'pagina',
      accion: {
        t: 'Ver en Mi página',
        ico: 'abrir',
        puede: () => basePuede() && (opciones.puedePagina?.() ?? true),
        run: () => { opciones.verEnPagina!(actual()); },
      },
    });
  }
  if (opciones.moverPapelera && (opciones.puedePapelera?.() ?? true)) {
    salida.push({
      clave: 'papelera',
      accion: {
        t: 'Mover a la papelera',
        ico: 'sacar',
        tono: 'rojo',
        puede: () => basePuede() && (opciones.puedePapelera?.() ?? true),
        run: () => { opciones.moverPapelera!(actual()); },
      },
    });
  }
  return salida;
}

export function crearSpecRamoAdmin118(opciones: RamoAdminOpciones118): FilaGestos118 {
  const accionesDe = (el: HTMLElement): AccionClave118[] => {
    if (!opciones.puede() || estaDeshabilitado(el)) return [];
    const ramo = opciones.ramoDe(el);
    if (!ramo) return [];
    return accionesRamoAdmin118(el, ramo, opciones);
  };
  return {
    id: 'catalogo-ramos-taller-118',
    sel: '[data-gestos-catalogo]',
    puede: (el) => opciones.puede()
      && !estaDeshabilitado(el)
      && !!opciones.ramoDe(el)
      && accionesDe(el).length > 0,
    menu: (el) => {
      const ramo = opciones.ramoDe(el);
      if (!ramo) return null;
      const items = accionesDe(el).map(({ accion }) => accion);
      if (items.length === 0) return null;
      return { t: ramo.name, s: 'Catálogo', items };
    },
  };
}
