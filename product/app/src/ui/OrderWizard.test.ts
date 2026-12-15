// Apartar el pedido (lote 4, P-52, variante A de Fable) sobre el sistema base. Datos ficticios. Las hojas se dibujan en el
// doble para leer lo que ofrecen; `data-open` dice si la hoja está abierta de verdad.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const taps = vi.hoisted(() => new Map<string, () => void>());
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
// P-53 (5A): el grano del papel es un PNG que vitest no carga.
vi.mock('./system/paperGrain', () => ({ PAPER_GRAIN: 1 }));
vi.mock('lucide-react-native', async () => {
  const d = await import('./system/testDoubles');
  return d.lucideDouble([...d.LUCIDE_NAMES, 'ChevronLeft', 'MoreVertical', 'Share2', 'Calendar']);
});
vi.mock('./system/BottomSheet', () => ({
  SystemSheet: ({ open, title, children, footer }: { open: boolean; title: string; children?: ReactNode; footer?: ReactNode }) =>
    createElement('section', { 'data-sheet': title, 'data-open': String(open) }, children, footer, createElement('hr', { 'data-end': title })),
}));
vi.mock('./textScale', () => ({
  LARGE_TEXT: 1.5, TITLE_MAX_SCALE: 1.3, ONE_LINE_MAX_SCALE: 1.2, useTextScale: () => 1, cappedSize: (size: number) => size,
}));
vi.mock('./kit', () => ({
  useReducedMotion: () => false, useBack: () => undefined,
  Notice: ({ children }: { children?: ReactNode }) => createElement('p', null, children),
  Body: ({ children }: { children?: ReactNode }) => createElement('p', null, children),
  Button: ({ label }: { label: string }) => createElement('button', null, label),
}));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('../platform/haptics', () => ({ successHaptic() {} }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('../platform/share', () => ({ onShareSheetOpen() {}, prepareQuoteImage: async () => ({ problem: 'capture' }), shareQuoteText: async () => 'shared' }));

import type { SessionApi } from '../shell/useSession';
import { OrderWizard } from './OrderWizard';
import { readable } from './system/testDoubles';

const quote = { id: 'cot-aceptada', status: 'aceptada', clientId: 'cli-1', modelId: null, title: 'Ramo Primaveral', finalPriceCents: 104000, lines: [] };
const baseApi = {
  phase: 'lista', message: '', setMessage() {}, change: vi.fn(), ordersEnabled: true, viewStale: false, busy: false, reread: async () => true,
  conflicts: [], quoteData: { depositPercent: 50, quotes: [quote], clients: [{ id: 'cli-1', name: 'Lía Ficticia' }] },
  orderData: { orders: [], payments: [], shifts: [], zones: [] },
} as unknown as SessionApi;

function render(extra: Partial<SessionApi> = {}) {
  return readable(renderToStaticMarkup(createElement(OrderWizard, {
    api: { ...baseApi, ...extra } as SessionApi, source: { kind: 'quote', id: quote.id }, orderId: 'nuevo', onBack() {}, onSaved() {},
  })));
}


const NOW = new Date('2026-12-15T18:00:00Z');
function at<T>(run: () => T): T {
  vi.useFakeTimers({ now: NOW });
  try { return run(); } finally { vi.useRealTimers(); }
}
function footer(html: string): string {
  const start = html.indexOf('data-testid="pie-de-accion"');
  return html.slice(start, html.indexOf('<section', start));
}
function checked(html: string): string[] {
  return [...html.matchAll(/role="radio" aria-label="([^"]+)" aria-checked="true"/g)].map((match) => match[1]!);
}
const source = readFileSync(join(__dirname, 'OrderWizard.tsx'), 'utf8');

describe('P-52 · apartar el pedido', () => {
  it('una sola pantalla: cotización aceptada, fechas rápidas, entrega y anticipo con su cifra', () => {
    const html = at(() => render());
    expect(html).toContain('Apartar pedido');
    expect(html).toContain('Ramo Primaveral');
    expect(html).toContain('Lía Ficticia · Total $1,040.00');
    for (const label of ['Hoy 15 dic', 'Mañana 16 dic', 'Jue 17 dic', 'Otra fecha…', 'Anticipo 50 % · $520.00', 'Todo · $1,040.00', 'Otro importe', 'Sin anticipo']) {
      expect(html).toContain(`aria-label="${label}"`);
    }
    expect(html).toContain('Falta elegir');
    // Lo elegido es pizarra con palomita (rol radio), nunca tinta llena: el anticipo sugerido y el efectivo, sin fecha ni hora.
    expect(checked(html)).toEqual(['Anticipo 50 % · $520.00', 'Efectivo']);
    expect(html).toMatch(/aria-label="Hora acordada \(opcional\)"[^>]*value=""/);
    expect(html).not.toMatch(/Confirmar pedido|Continuar sin anticipo|Usar anticipo de/);
    expect(html).not.toContain('Domicilio de entrega');
  });

  it('pie estándar: «Faltará $520.00» y «Apartar con $520.00», apagado sin fecha y diciendo por qué', () => {
    const pie = footer(at(() => render()));
    expect(pie).toContain('Faltará');
    expect(pie).toContain('$520.00');
    expect(pie.match(/<button/g)).toHaveLength(1);
    expect(pie).toMatch(/<button[^>]*aria-label="Apartar con \$520\.00"[^>]*aria-disabled="true"|<button[^>]*disabled=""[^>]*aria-label="Apartar con \$520\.00"/);
    expect(pie).toContain('Elige la fecha de entrega para apartar el pedido.');
  });

  it('el resumen dice lo que se anota hoy, aparte del total', () => {
    const html = at(() => render());
    const summary = html.slice(html.indexOf('data-testid="resumen-apartar"'), html.indexOf('data-testid="pie-de-accion"'));
    expect(summary).toMatch(/Total[\s\S]*\$1,040\.00[\s\S]*Se anota hoy[\s\S]*\$520\.00/);
  });

  it('con los pedidos en pausa o una vista vieja, lo dice arriba y el botón sigue apagado', () => {
    const paused = at(() => render({ ordersEnabled: false }));
    expect(paused).toContain('aria-label="Apartar con $520.00"');
    expect(footer(paused)).toContain('Los pedidos están en pausa.');
    const stale = at(() => render({ viewStale: true }));
    expect(stale).toContain('Volver a leer');
  });

  it('usa las piezas del lote 1 tal como están: «Sí, anotar de más», StaleViewNotice y screenMessage', () => {
    expect(source).toContain("import { overpayment } from './overpayment';");
    expect(source).toContain("label: 'Sí, anotar de más'");
    expect(source).toContain('<StaleViewNotice api={api} />');
    expect(source).toContain('screenMessage(api.message)');
  });

  it('salir con datos escritos pide confirmar en una hoja; descartar no guarda nada', () => {
    expect(source).toMatch(/<ConfirmSheet open=\{sheet === 'leave'\} question="¿Salir sin guardar este pedido\?"/);
    expect(source).toContain('confirmLabel="Descartar el pedido"');
  });

  it('costo del envío al salir del campo toma el formato único (M13)', () => {
    const field = /<SystemField label="Costo del envío"[\s\S]*?\/>/.exec(source)?.[0] ?? '';
    expect(field).toMatch(/onBlur=\{\(\) => \{ if \(amountOnBlur\(shipping\) !== shipping\) setShipping\(amountOnBlur\(shipping\)\); \}\}/);
  });
});
