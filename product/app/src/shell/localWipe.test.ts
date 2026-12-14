// P-40 (#374): signing in on a phone used without an account never erases her work until she confirms it.
import { describe, expect, it } from 'vitest';
import { LOCAL_COPY } from '../ui/accountCopy';
import { localWarning, planLink, type LinkInput } from './accountLink';
import { floristError } from './floristError';

const local: LinkInput = {
  deviceId: null, syncState: null, canRenew: false, storedUid: null, signedInUid: 'uid-ana', unsent: 3, keepUnsent: false, parkedUids: [],
};

describe('P-40: entrar sin perder lo hecho sin cuenta', () => {
  it('asks before a first link erases unsent local work', () => {
    expect(planLink(local)).toEqual({ kind: 'confirm-local', unsent: 3 });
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
    expect(LOCAL_COPY.erase('2 cotizaciones y 1 clienta')).toBe('Entrar y borrar 2 cotizaciones y 1 clienta');
  });
});
