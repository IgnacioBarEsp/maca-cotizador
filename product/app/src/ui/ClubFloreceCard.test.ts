// The Club Florece card drawn (#199, P-28). Fictitious data.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { clubMotive, clubView, type ClubOrderInput } from '../club/clubFlorece';
import { ClubFloreceSheet, clubRowMeta } from './ClubFloreceCard';

vi.mock('react-native', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return { Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles }, Text: block, View: block };
});
vi.mock('react-native-svg', () => ({ default: () => createElement('svg'), Circle: () => null, Ellipse: () => null }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }) }) }));
vi.mock('./system/BottomSheet', () => ({ SystemSheet: ({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) => createElement('section', { title }, children, footer) }));
vi.mock('./system/Button', () => ({ SystemButton: ({ label }: { label: string }) => createElement('button', null, label) }));
vi.mock('./system/ListRow', () => ({ ListRow: ({ title, meta }: { title: string; meta?: string }) => createElement('p', null, `${title}: ${meta}`) }));
vi.mock('./system/Notice', () => ({
  Notice: ({ text, action }: { text: string; action?: { label: string; accessibilityLabel?: string } }) =>
    createElement('p', { role: 'alert' }, text, action && createElement('button', { 'aria-label': action.accessibilityLabel }, action.label)),
}));

const orders = (n: number): ClubOrderInput[] => Array.from({ length: n }, (_, i) => ({
  id: `o${i}`, clientId: 'c1', state: 'entregado', itemsCents: 68000, totalCents: 68000, createdAt: '2026-12-02T18:00:00Z',
}));
const paid = (list: ClubOrderInput[]) => list.map((o) => ({ orderId: o.id, amountCents: o.totalCents }));
const clubOf = (list: ClubOrderInput[], extra: Partial<Parameters<typeof clubView>[0]> = {}) => ({
  view: clubView({ clientIds: ['c1'], orders: list, payments: paid(list), stored: [], today: '2026-12-14', synced: true, ...extra }),
  busy: false, error: null, redeem: () => {}, undo: () => {}, motive: (id: string) => clubMotive(list.find((o) => o.id === id)!, paid(list)),
});
const draw = (list: ClubOrderInput[], extra: Partial<Parameters<typeof clubView>[0]> = {}) => renderToStaticMarkup(createElement(ClubFloreceSheet, {
  open: true, onClose: () => {}, orders: list.map(({ id }) => ({ id, title: `Ramo ${id}` })), club: clubOf(list, extra),
}));

describe('hoja del Club Florece', () => {
  it('en la ficha es un renglón: solo añade algo cuando hay algo que hacer', () => {
    expect(clubRowMeta(clubOf(orders(3)).view)).toBeUndefined();
    expect(clubRowMeta(clubOf(orders(8)).view)).toBe("Ya puede recibir su d'tallito sorpresa");
    expect(draw(orders(1))).toContain('Ramo o0: Sumó 1 d&#x27;tallito');
  });

  it('3 de 8: no redemption, no undo, no year, no «ver pedido»', () => {
    const html = draw(orders(3));
    expect(html).toContain('3 de 8');
    expect(html).toContain("d&#x27;tallitos · hasta el 31 de diciembre");
    expect(html).not.toContain('2026');
    expect(html).not.toContain('Canjear');
    expect(html).not.toContain('Deshacer');
    expect(html).not.toContain('ver pedido');
    expect(html).not.toContain('No cuenta');
  });

  it('never shows an amount or an order state (Clientes privacy rule, C-04)', () => {
    const owed = orders(8).map((o, i) => (i === 7 ? { ...o, state: 'cancelado' as const } : o));
    for (const html of [draw(orders(3)), draw(orders(8)), draw(owed, { stored: [{ id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c1-1-r1', redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'f', undoneAt: null }] })]) {
      expect(html).not.toContain('$');
      expect(html).not.toMatch(/entregado|cancelado|saldo/i);
    }
  });

  it('8 de 8: one redeem action and no «solo en este teléfono» notice', () => {
    const html = draw(orders(8));
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('Canjear d&#x27;tallito sorpresa');
    expect(html).not.toContain('El canje se guarda solo en este teléfono');
  });

  it('after the redemption: «Deshacer» named for its card, without a help line', () => {
    const stored = [{ id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c1-1-r1', redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'f', undoneAt: null }];
    const html = draw(orders(8), { stored });
    expect(html).toContain('Tarjeta 1 canjeada');
    expect(html).toContain('aria-label="Deshacer canje de la tarjeta 1"');
    expect(html).not.toContain('El canje se guarda solo en este teléfono');
    expect(html).not.toMatch(/solo deshace|sincroniz/);
  });
});
