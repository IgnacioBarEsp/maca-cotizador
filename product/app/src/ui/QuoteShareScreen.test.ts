// Tarjeta de cotización (lote 4, P-51, variante A de Fable) sobre el sistema base: qué ve la florista en cada estado, qué
// recibe la clienta y dónde vive cada acción (el pie, «⋮» o una hoja). Datos ficticios. Las hojas se dibujan abiertas en
// el doble para leer lo que ofrecen; `data-open` dice si la hoja está abierta de verdad.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const taps = vi.hoisted(() => new Map<string, () => void>());
// El tema de la pantalla: Día fijo hasta el lote 7; las pruebas de la banda de Noche lo cambian.
const scheme = vi.hoisted(() => ({ value: 'dia' as 'dia' | 'noche' }));
vi.mock('./quoteScheme', () => ({ get EDITOR_SCHEME() { return scheme.value; } }));
vi.mock('react-native', async () => {
  const d = (await import('./system/testDoubles')).reactNativeDouble;
  return {
    ...d,
    AppState: { addEventListener: () => ({ remove() {} }) },
    Image: () => null,
    Pressable: (props: { accessibilityLabel?: string; onPress?: () => void }) => {
      if (props.accessibilityLabel && props.onPress) taps.set(props.accessibilityLabel, props.onPress);
      return d.Pressable(props as never);
    },
  };
});
vi.mock('react-native-reanimated', async () => (await import('./system/testDoubles')).reanimatedDouble);
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
vi.mock('react-native-svg', async () => (await import('./system/testDoubles')).svgDouble);
vi.mock('lucide-react-native', async () => {
  const d = await import('./system/testDoubles');
  return d.lucideDouble([...d.LUCIDE_NAMES, 'ChevronLeft', 'MoreVertical', 'Share2']);
});
vi.mock('./system/BottomSheet', () => ({
  SystemSheet: ({ open, title, children, footer }: { open: boolean; title: string; children?: ReactNode; footer?: ReactNode }) =>
    createElement('section', { 'data-sheet': title, 'data-open': String(open) }, children, footer, createElement('hr', { 'data-end': title })),
}));
vi.mock('./textScale', () => ({
  LARGE_TEXT: 1.5, TITLE_MAX_SCALE: 1.3, ONE_LINE_MAX_SCALE: 1.2, useTextScale: () => 1, cappedSize: (size: number) => size,
}));
vi.mock('./kit', () => ({ useReducedMotion: () => false, useBack: () => undefined }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('../platform/haptics', () => ({ successHaptic() {} }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('../platform/share', () => ({ onShareSheetOpen() {}, prepareQuoteImage: async () => ({ problem: 'capture' }), shareQuoteText: async () => 'shared' }));

import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { NOCHE_PREVIEW_NOTE, QuoteShareScreen, routeNotice } from './QuoteShareScreen';
import { readable } from './system/testDoubles';

const FUTURE = '2099-12-31';
const PAST = '2026-01-01';
const baseQuote = {
  id: 'cot-estado', clientId: 'cli-1', title: 'Ramo Primaveral', status: 'borrador',
  finalPriceCents: 145000, costCents: 65432, shareDescription: 'Rosas y eucalipto',
  shareDepositPercent: 50, shareImage: false, sharePhotoKey: null, validUntil: FUTURE,
  references: [{ label: 'Ref secreta', priceCents: 99999 }],
} as unknown as QuoteRecord;
const baseApi = {
  phase: 'lista', message: '', setMessage() {}, change: vi.fn(), ordersEnabled: true, catalog: null,
  conflicts: [], failed: [], session: null,
  quoteData: { validDays: 3, depositPercent: 50, quotes: [], clients: [{ id: 'cli-1', name: 'Valeria Ficticia', phone: '5550001111', notes: 'NOTA_SECRETA' }] },
  orderData: { orders: [] },
} as unknown as SessionApi;

function render(patch: Record<string, unknown> = {}, extraApi: Partial<SessionApi> = {}, extraProps: Record<string, unknown> = {}) {
  const quote = { ...baseQuote, ...patch } as unknown as QuoteRecord;
  const api = { ...baseApi, ...extraApi, quoteData: { ...baseApi.quoteData, quotes: [quote], ...(extraApi.quoteData ?? {}) } } as unknown as SessionApi;
  taps.clear();
  return readable(renderToStaticMarkup(createElement(QuoteShareScreen, {
    api, quote, backLabel: 'Cotización', onBack() {}, onAdjust() {}, onClient() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {}, ...extraProps,
  })));
}

/** Lo que hay dentro de una hoja, por su título. */
function sheet(html: string, title: string): string {
  const start = html.indexOf(`data-sheet="${title}"`);
  return start < 0 ? '' : html.slice(start, html.indexOf(`data-end="${title}"`, start));
}
const MENU = 'Acciones de la cotización';
/** El pie fijo: la cifra, el anticipo y su único botón. */
function footer(html: string): string {
  const start = html.indexOf('data-testid="pie-de-accion"');
  return html.slice(start, html.indexOf('<section', start));
}
/** Lo que se ve: sin las hojas cerradas. */
function visible(html: string): string {
  return html.replace(/<section data-sheet="([^"]*)" data-open="false">[\s\S]*?<hr data-end="\1"\/>/g, "");
}
/** Las etiquetas de las filas de «⋮». */
function options(html: string): string[] {
  return [...sheet(html, MENU).matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map((match) => match[1]!);
}

describe('P-51 · tarjeta de cotización', () => {
  it('lista para enviar: el documento lleva foto opcional, nombre, «Para», precio, anticipo, vigencia y la marca; el pie dice el precio y «Enviar»', () => {
    const html = render();
    const doc = html.slice(html.indexOf('data-testid="documento-cotizacion"'), html.indexOf('data-testid="pie-de-accion"'));
    expect(html).toContain('Revisa y envía');
    expect(doc).toContain('Ramo Primaveral');
    expect(doc).toContain('Para: <span');
    expect(doc).toContain('Valeria Ficticia');
    expect(doc).toContain('$1,450.00');
    expect(doc).toContain('Anticipo para apartar (50 %): $725.00');
    expect(doc).toMatch(/Válida hasta el/);
    expect(doc).toContain("MACA D'tallitos florales".replace("'", '&#x27;'));
    expect(doc).toContain('data-svg="moño"');
    // Lo de la florista nunca entra a la imagen.
    expect(doc).not.toMatch(/654\.32|999\.99|NOTA_SECRETA|5550001111|Ref secreta|Ajusta|Agrega una foto/);
    const pie = footer(html);
    expect(pie).toContain('$1,450.00');
    expect(pie).toContain('Anticipo $725.00');
    expect(pie.match(/<button/g)).toHaveLength(1);
    expect(pie).toMatch(/aria-label="Enviar"/);
    expect(options(html)).toEqual(['Ya la mandé', 'Cambiar clienta o fotos', 'Guardar como ramo nuevo']);
    expect(sheet(html, MENU)).toContain('data-open="false"');
  });

  it('sin foto, el documento no guarda hueco ni pide «Agrega una foto»', () => {
    const html = render();
    expect(html).not.toContain('"aspectRatio"');
    expect(html).not.toMatch(/Agrega una foto|Sin foto cargada/);
  });

  it('la imagen siempre sale en papel de Día, también con la app en Noche (nota 1 de Fable)', () => {
    const source = readFileSync(join(__dirname, 'quoteCardParts.tsx'), 'utf8');
    expect(source).toContain('<SystemProvider scheme="dia"><DocumentBody');
  });

  it('un Ramo especial cambia su lista en una hoja, no en un panel dentro de la pantalla (#49)', () => {
    const html = render({}, {}, { description: 'Doce rosas', onChangeDescription() {} });
    expect(options(html)).toEqual(['Cambiar la lista de flores', 'Ya la mandé', 'Cambiar clienta o fotos', 'Guardar como ramo nuevo']);
    expect(sheet(html, 'Lista de flores de la tarjeta')).toContain('data-open="false"');
  });

  it('sin clienta: no hay «Enviar» apagado; el pie lleva a elegirla', () => {
    const html = render({ clientId: null });
    expect(footer(html)).toMatch(/aria-label="Elegir clienta"/);
    expect(footer(html)).not.toMatch(/aria-label="Enviar"/);
    expect(options(html)).toEqual(['Cambiar clienta o fotos', 'Guardar como ramo nuevo']);
  });

  it('por responder: «Ya aceptó» en el pie; la otra respuesta, compartir otra vez, otra versión, «No la mandé» y cancelar en «⋮»', () => {
    const html = render({ status: 'enviada' });
    expect(html).toContain('Esperando respuesta de Valeria');
    expect(footer(html)).toMatch(/aria-label="Ya aceptó"/);
    expect(options(html)).toEqual(['No le interesó', 'Enviar otra vez', 'Hacer otra versión', 'No la mandé', 'Cancelar cotización']);
    // La app no sabe si el mensaje salió, así que nunca lo dice.
    const today = render({ status: 'enviada', sentAt: new Date().toISOString() });
    expect(today.replace(/ /g, ' ')).toContain('Valeria Ficticia · desde hoy');
    for (const shown of [html, today]) expect(visible(shown)).not.toMatch(/enviada|enviad[ao]|mandaste|se envió/i);
    // Cancelar no tiene vuelta: pide confirmación en su hoja.
    expect(sheet(html, '¿Cancelar esta cotización?')).toContain('Ya no podrás enviarla.');
  });

  it('vencida: el pie hace otra versión; «Ya aceptó» y «No le interesó» siguen en «⋮», sin compartir', () => {
    const html = render({ status: 'enviada', validUntil: PAST });
    expect(html).toContain('Vencida');
    expect(footer(html)).toMatch(/aria-label="Hacer otra versión"/);
    expect(options(html)).toEqual(['Ya aceptó', 'No le interesó', 'Cancelar cotización']);
  });

  it('aceptada: el pie aparta el pedido o lo abre; si está bloqueado o pausado, otra versión con su aviso', () => {
    const accepted = render({ status: 'aceptada' });
    expect(accepted).toContain('Aceptada');
    expect(accepted).toContain('Falta elegir el día de entrega.');
    expect(footer(accepted)).toMatch(/aria-label="Apartar pedido"/);
    expect(options(accepted)).toEqual(['Hacer otra versión']);
    const withOrder = render({ status: 'aceptada' }, { orderData: { orders: [{ id: 'ord-1', folio: 'D4-0142-B', quoteId: 'cot-estado' }] } as never });
    expect(footer(withOrder)).toMatch(/aria-label="Ver pedido D4-0142-B"/);
    const blocked = render({ status: 'aceptada' }, { failed: [{ opId: 'op-1', op: { entity: 'order', entityId: 'ord-1', kind: 'create', fields: { quoteId: 'cot-estado' } } }] as never });
    expect(footer(blocked)).toMatch(/aria-label="Hacer otra versión"/);
    expect(blocked).toContain('Revisa el aviso de este pedido.');
    expect(withOrder + blocked).not.toContain('Falta elegir el día');
    expect(options(blocked)).toEqual([]);
    const paused = render({ status: 'aceptada' }, { ordersEnabled: false } as never);
    expect(footer(paused)).toMatch(/aria-label="Hacer otra versión"/);
  });

  it.each(['rechazada', 'cancelada'] as const)('%s: solo «Hacer otra versión», en el pie, y sin «⋮»', (status) => {
    const html = render({ status });
    expect(footer(html)).toMatch(/aria-label="Hacer otra versión"/);
    expect(html).not.toContain('aria-label="Acciones de la cotización"');
    expect(html).not.toMatch(/aria-label="Enviar/);
  });

  it('el aviso flotante lleva «Deshacer» de lo que marcó compartir y de una respuesta; «Deshacer» llama a la versión de hoy', () => {
    const source = readFileSync(join(__dirname, 'QuoteShareScreen.tsx'), 'utf8');
    expect(source).toContain("tell(text, undo ? () => latest.current.unsend() : undefined)");
    expect(source).toContain('tell(quoteAnswers[next].done, () => latest.current.undoAnswer())');
    expect(source).toContain('latest.current = { unsend, undoAnswer };');
  });

  it('omite datos privados del origen y ofrece una sola acción de compartir', () => {
    const privateFields = { address: 'DOMICILIO_CENTINELA', recipientPhone: 'TELEFONO_CENTINELA',
      addressRefs: 'REFERENCIA_CENTINELA', cardMessage: 'TARJETA_CENTINELA', notes: 'NOTAS_CENTINELA', receiverName: 'RECEPTORA_CENTINELA' };
    const html = render({ ...privateFields, title: 'Ramo ficticio' });
    expect(html).not.toContain('CENTINELA');
    expect(html.match(/aria-label="Enviar"/g)).toHaveLength(1);
    expect(html).toContain('Ramo ficticio');
  });

  describe('lo que el requisito exige y solo se veía en Edge (QA, m1 del #406)', () => {
    it('«Cancelar cotización» en «⋮» abre su confirmación y no escribe nada', () => {
      const change = vi.fn();
      vi.stubGlobal('requestAnimationFrame', (task: () => void) => { task(); return 0; });
      render({ status: 'enviada' }, { change } as never);
      const cancel = taps.get('Cancelar cotización');
      expect(cancel).toBeTypeOf('function');
      cancel!();
      expect(change).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });

    it('el aviso de lo que se hizo conserva «Deshacer» en el flotante y en la banda (m3)', () => {
      const undo = () => undefined;
      expect(routeNotice('Quedó por responder.', undo)).toEqual({ toast: { text: 'Quedó por responder.', onUndo: undo } });
      const long = 'Guardamos la imagen. El texto quedó copiado; pégalo en el chat';
      expect(routeNotice(long, undo)).toEqual({ band: { tone: 'pizarra', message: long, onUndo: undo } });
      expect(routeNotice(long)).toEqual({ band: { tone: 'pizarra', message: long, onUndo: undefined } });
    });

    it('la banda con «Deshacer» lo dibuja como acción y lo quita a los 5 s, como el flotante', () => {
      const source = readFileSync(join(__dirname, 'QuoteShareScreen.tsx'), 'utf8');
      expect(source).toContain("action={notice.onUndo ? { label: 'Deshacer'");
      expect(source).toMatch(/setTimeout\(\(\) => setFeedback\([\s\S]*?TOAST_LIFE_MS\)/);
    });

    it('en Noche la banda dice que la imagen sale en papel claro; en Día no hace falta', () => {
      scheme.value = 'noche';
      try {
        expect(render()).toContain(NOCHE_PREVIEW_NOTE);
      } finally {
        scheme.value = 'dia';
      }
      expect(render()).not.toContain(NOCHE_PREVIEW_NOTE);
    });

    it('el foco vuelve a «⋮»: el botón recibe la referencia, no un View que lo envuelve (m2)', () => {
      const parts = readFileSync(join(__dirname, 'quoteCardParts.tsx'), 'utf8');
      expect(parts).toContain('controlRef={menuRef}');
      expect(parts).not.toMatch(/<View ref=\{menuRef\}/);
      const icon = readFileSync(join(__dirname, 'system/IconButton.tsx'), 'utf8');
      expect(icon).toContain('ref={controlRef}');
    });

    it('la imagen preparada vale solo para la clienta con que se preparó (decisión 8)', () => {
      const source = readFileSync(join(__dirname, 'QuoteShareScreen.tsx'), 'utf8');
      expect(source).toContain('image.client === clientName');
    });
  });
});
