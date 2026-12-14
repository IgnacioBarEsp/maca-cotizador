// P-40 (#374): signing in on a phone used without an account never erases her work until she confirms it.
import { describe, expect, it } from 'vitest';
import { LOCAL_COPY } from '../ui/accountCopy';
import { describeUnsent, localWarning, planLink, type LinkInput } from './accountLink';
import { floristError } from './floristError';

const local: LinkInput = {
  deviceId: null, syncState: null, canRenew: false, storedUid: null, signedInUid: 'uid-ana', unsent: 3, keepUnsent: false, parkedUids: [],
};

describe('P-40: entrar sin perder lo hecho sin cuenta', () => {
  it('asks before a first link erases unsent local work', () => {
    expect(planLink(local)).toEqual({ kind: 'confirm-local', unsent: 3 });
  });

  it('one unsent change is enough to ask', () => {
    expect(planLink({ ...local, unsent: 1 })).toEqual({ kind: 'confirm-local', unsent: 1 });
  });

  it('erases only once she chooses «Entrar y borrar …»', () => {
    expect(planLink({ ...local, discardLocal: true })).toEqual({ kind: 'first-link', park: false, restore: false });
  });

  it('a phone without an account and without work enters as before, with no window', () => {
    expect(planLink({ ...local, unsent: 0 })).toEqual({ kind: 'first-link', park: false, restore: false });
  });

  it('a linked phone keeps its own decisions: same account renews, another one asks to switch', () => {
    const linked = { ...local, deviceId: 'dev-1', canRenew: true, storedUid: 'uid-ana' };
    expect(planLink(linked)).toEqual({ kind: 'renew', deviceId: 'dev-1' });
    expect(planLink({ ...linked, signedInUid: 'uid-bety' })).toEqual({ kind: 'confirm-switch', unsent: 3 });
  });

  it('a revoked device is not a phone without an account: it is not asked about local work', () => {
    expect(planLink({ ...local, deviceId: 'dev-1', syncState: 'revoked' }).kind).toBe('first-link');
  });

  it('the warning reaches the florist as written and names what goes', () => {
    const text = localWarning('2 cotizaciones y 1 clienta');
    expect(floristError(new Error(text))).toBe(text);
    expect(text).toContain('2 cotizaciones y 1 clienta');
    expect(LOCAL_COPY.label('2 cotizaciones')).toContain('(2 cotizaciones)');
    expect(LOCAL_COPY.stay).toBe('Seguir sin cuenta');
    // Ronda 2 (Gemini M-1): the data is a visible line and the verb stays short and fixed, also at 200 %.
    expect(LOCAL_COPY.note('2 cotizaciones y 1 clienta')).toBe('Lo de este teléfono no pasa a tu cuenta: 2 cotizaciones y 1 clienta.');
    expect(LOCAL_COPY.erase).toBe('Borrar de este teléfono y entrar');
  });
});

describe('P-40 revisión de código: el conteo en palabras de florista, los seis tipos', () => {
  const none = { orders: [], payments: 0, clients: [], quotes: 0, catalog: 0, photos: 0, recovered: 0 };
  it('names each kind in singular', () => {
    expect(describeUnsent({ ...none, orders: ['L0-1'] })).toBe('1 pedido');
    expect(describeUnsent({ ...none, payments: 1 })).toBe('1 pago');
    expect(describeUnsent({ ...none, clients: ['Rosa'] })).toBe('1 clienta');
    expect(describeUnsent({ ...none, quotes: 1 })).toBe('1 cotización');
    expect(describeUnsent({ ...none, catalog: 1 })).toBe('1 cambio de precios');
    expect(describeUnsent({ ...none, photos: 1 })).toBe('1 foto');
  });
  it('names each kind in plural and joins them with «y»', () => {
    expect(describeUnsent({ orders: ['a', 'b'], payments: 2, clients: ['c', 'd'], quotes: 2, catalog: 2, photos: 2, recovered: 0 }))
      .toBe('2 pedidos, 2 pagos, 2 clientas, 2 cotizaciones, 2 cambios de precios y 2 fotos');
    expect(describeUnsent({ ...none, quotes: 2, clients: ['Rosa'] })).toBe('1 clienta y 2 cotizaciones');
    expect(describeUnsent(none)).toBe('');
  });
});
