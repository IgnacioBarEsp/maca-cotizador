// The Club Florece card drawn (#199, P-28). Fictitious data.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { clubView, type ClubOrderInput } from '../club/clubFlorece';
import { ClubFloreceCard } from './ClubFloreceCard';

vi.mock('react-native', () => {
  const block = ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) =>
    createElement('div', { 'aria-label': accessibilityLabel }, children);
  return { Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles }, Text: block, View: block };
});
vi.mock('react-native-svg', () => ({ default: () => createElement('svg'), Circle: () => null, Ellipse: () => null }));
vi.mock('./kit', () => ({
  Button: ({ label }: { label: string }) => createElement('button', null, label),
  Notice: ({ children }: { children: ReactNode }) => createElement('p', { role: 'alert' }, children),
  Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) => createElement('button', { 'aria-label': accessibilityLabel }, children),
}));

const orders = (n: number): ClubOrderInput[] => Array.from({ length: n }, (_, i) => ({
  id: `o${i}`, clientId: 'c1', state: 'entregado', itemsCents: 68000, totalCents: 68000, createdAt: '2026-12-02T18:00:00Z',
}));
const draw = (list: ClubOrderInput[], extra: Partial<Parameters<typeof clubView>[0]> = {}) => renderToStaticMarkup(createElement(ClubFloreceCard, {
  view: clubView({ clientIds: ['c1'], orders: list, payments: list.map((o) => ({ orderId: o.id, amountCents: o.totalCents })), stored: [], today: '2026-12-14', synced: true, ...extra }),
  busy: false, error: null, onRedeem: () => {}, onUndo: () => {},
}));

describe('ClubFloreceCard', () => {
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

  it('8 de 8: one redeem action and the notice', () => {
    const html = draw(orders(8));
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('Canjear d&#x27;tallito sorpresa');
    expect(html).toContain('El canje se guarda solo en este teléfono');
  });

  it('after the redemption: «Deshacer» named for its card, without a help line', () => {
    const stored = [{ id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c1-1-r1', redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'f', undoneAt: null }];
    const html = draw(orders(8), { stored });
    expect(html).toContain('Tarjeta 1 canjeada');
    expect(html).toContain('aria-label="Deshacer canje de la tarjeta 1"');
    expect(html).toContain('El canje se guarda solo en este teléfono');
    expect(html).not.toMatch(/solo deshace|sincroniz/);
  });
});
