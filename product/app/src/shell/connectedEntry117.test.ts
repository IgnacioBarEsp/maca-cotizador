// #594: con la política 117, una cuenta vinculada que no puede llegar a v1.17 ve la entrada v1.17 con su aviso, nunca la
// app anterior (#416). Aquí se monta la entrada conectada y se lee la decisión de Root.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from '../ui/mountedDom';
import { ConnectedEntry117 } from './ConnectedEntry117';
import { entryNotice117, UPDATE_REQUIRED_117 } from './entryPolicy117';
import type { SessionApi } from './useSession';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({ entry: null as Record<string, any> | null }));

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, useColorScheme: () => 'light' }));
vi.mock('../ui/textScale', () => ({ useTextScale: () => 1 }));
vi.mock('./submitEntry117', () => ({ submitEntry117: vi.fn(async () => ({ kind: 'notice', message: '' })) }));
vi.mock('../ui/Entry117', () => ({ Entry117: (props: Props) => { ui.entry = props; return null; } }));

const screen = fakeScreen(() => { ui.entry = null; });
const restricted = { allowGuest: false };
let api: Record<string, any>;

const mount = (notice?: string, allowGuest = false) =>
  screen.mount(() => createElement(ConnectedEntry117, { api: api as unknown as SessionApi, allowGuest, ...(notice === undefined ? {} : { notice }) }));

beforeEach(() => {
  api = { busy: false, welcomeReplay: true, session: { linkedCode: 'D1', hasCredential: () => true }, report: null, finishWelcome: vi.fn(async () => {}) };
});

describe('ConnectedEntry117 con el aviso del estado (#594)', () => {
  it('needs_password: el aviso toma el lugar de la nota y no hay «Volver al taller»', async () => {
    api.report = { state: 'needs_password' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe('Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.');
    expect(ui.entry!.onBack).toBeUndefined();
    expect(ui.entry!.allowGuest).toBe(false);
  });

  it('sin credencial: el mismo aviso de contraseña', async () => {
    api.session = { linkedCode: 'D1', hasCredential: () => false };
    await mount(entryNotice117(restricted, api.session, null));
    expect(ui.entry!.copy.accountNote).toBe('Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.');
    expect(ui.entry!.onBack).toBeUndefined();
  });

  it('update_required: el aviso de actualizar la app', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe(UPDATE_REQUIRED_117);
    expect(ui.entry!.onBack).toBeUndefined();
  });

  it('revoked: el aviso para volver a entrar, por teléfono y por cuenta', async () => {
    api.report = { state: 'revoked', revoked: 'device' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe('Este teléfono se desconectó de la cuenta. Entra otra vez con tu cuenta.');
    api.report = { state: 'revoked', revoked: 'account' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe('Tu cuenta ya no tiene acceso a MACA.');
    expect(ui.entry!.onBack).toBeUndefined();
  });

  it('sin aviso la entrada no cambia: su nota de siempre y «Volver al taller» al repetir la bienvenida', async () => {
    await mount();
    expect(ui.entry!.copy.accountNote).toBeUndefined();
    expect(typeof ui.entry!.onBack).toBe('function');
    ui.entry!.onBack();
    expect(api.finishWelcome).toHaveBeenCalledTimes(1);
  });
});

describe('Root con la política 117 (#594)', () => {
  const root = readFileSync(join(__dirname, 'Root.tsx'), 'utf8');

  it('decide la entrada con showsEntry117 en el ancho y en el cuerpo, antes de montar la Shell', () => {
    expect(root.match(/showsEntry117\(policy117, api\)/g)).toHaveLength(2);
    expect(root).not.toContain('needsEntry117(');
    const body = root.split('function GateBody')[1] ?? '';
    expect(body.indexOf('showsEntry117(policy117, api)')).toBeGreaterThan(-1);
    expect(body.indexOf('showsEntry117(policy117, api)')).toBeLessThan(body.indexOf('<Shell api={api} />'));
  });

  it('pasa el aviso del estado a la entrada v1.17', () => {
    expect(root).toContain('notice={entryNotice117(policy117, api.session, api.report)}');
  });
});
