// La entrada montada (#416, 1.2): bienvenida, «Entra con tu cuenta», lo hecho sin cuenta y la contraseña olvidada.
import { act, createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from '../ui/mountedDom';
import { FirstRunWelcome } from './FirstRunWelcome';
import type { SessionApi } from './useSession';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({
  door: null as Record<string, any> | null,
  buttons: new Map<string, Record<string, any>>(), fields: new Map<string, Record<string, any>>(), sheets: new Map<string, Record<string, any>>(),
  notices: [] as string[],
}));
const clear = () => { ui.door = null; ui.buttons.clear(); ui.fields.clear(); ui.sheets.clear(); ui.notices = []; };

vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: object) => styles }, View: ({ children }: Props) => children ?? null, Text: () => null,
}));
vi.mock('../ui/back', () => ({ useBack() {} }));
vi.mock('./Door', () => ({ Door: (props: Props) => { ui.door = props; return props.children ?? null; } }));
vi.mock('../ui/system/SystemProvider', () => ({ useSystem: () => ({ c: {}, t: {} }) }));
vi.mock('../ui/system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('../ui/system/CredentialField', () => ({ CredentialField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('../ui/system/Notice', () => ({ Notice: (props: Props) => { ui.notices.push(props.text); return null; } }));
vi.mock('../ui/system/BottomSheet', () => ({
  SystemSheet: (props: Props) => { if (!props.open) return null; ui.sheets.set(props.title, props); return createElement('div', null, props.children as ReactNode, props.footer as ReactNode); },
}));

const screen = fakeScreen(clear);
let api: Record<string, any>;
const draw = () => screen.redraw();
const press = async (label: string) => { await act(async () => { await ui.buttons.get(label)!.onPress(); }); await draw(); };
const write = async (label: string, value: string) => { await act(async () => { ui.fields.get(label)!.onChangeText(value); }); await draw(); };
const toForm = async () => { await press('Entrar con mi cuenta'); await write('Correo', 'ana@ejemplo.mx'); await write('Contraseña', 'ficticia'); };

beforeEach(async () => {
  api = {
    busy: false, message: '', localPrompt: null, welcomeReplay: false, setMessage: vi.fn((text: string) => { api.message = text; }),
    link: vi.fn(async () => true), finishWelcome: vi.fn(async () => {}), clearLocalPrompt: vi.fn(() => { api.localPrompt = null; }),
    sendPasswordReset: vi.fn(async () => ({ ok: true, message: 'Enlace enviado.' })),
  };
  await screen.mount(() => createElement(FirstRunWelcome, { api: api as unknown as SessionApi }));
});

describe('entrada a la app (#416)', () => {
  it('entra con la cuenta solo con los dos datos, y regresa a la bienvenida', async () => {
    await press('Entrar con mi cuenta');
    expect(ui.door!.title).toBe('Entra con tu cuenta');
    expect(ui.buttons.get('Entrar')!.disabled).toBe(true);
    await press('Entrar');
    expect(api.link).not.toHaveBeenCalled();
    await act(async () => { ui.door!.back.onPress(); });
    await draw();
    expect(ui.door!.title).toBe('Bienvenida a MACA');
    await toForm();
    await press('Entrar');
    expect(api.link).toHaveBeenCalledWith('ana@ejemplo.mx', 'ficticia', { discardLocal: false, carryLocal: false });
    expect(api.finishWelcome).toHaveBeenCalledTimes(1);
  });

  it('si la cuenta no entra, se queda en el formulario con su aviso', async () => {
    api.link = vi.fn(async () => { api.message = 'El correo o la contraseña no coinciden.'; return false; });
    await toForm();
    await press('Entrar');
    expect(ui.notices).toEqual(['El correo o la contraseña no coinciden.']);
    expect(api.finishWelcome).not.toHaveBeenCalled();
  });

  it('con trabajo sin cuenta, cada botón hace lo suyo y cerrar la hoja no borra ni entra', async () => {
    const prompt = { canCarry: true, unsent: '2 cotizaciones', carried: '2 cotizaciones', left: '1 precio' };
    await toForm();
    const open = async () => { api.localPrompt = prompt; await draw(); };
    await open();
    await act(async () => { ui.sheets.get('¿Qué hago con lo hecho sin cuenta?')!.onClose(); });
    expect(api.link).not.toHaveBeenCalled();
    expect(api.finishWelcome).not.toHaveBeenCalled();
    await open();
    await press('Llevarlo a mi cuenta');
    expect(api.link).toHaveBeenLastCalledWith('ana@ejemplo.mx', 'ficticia', { discardLocal: false, carryLocal: true });
    await write('Contraseña', 'ficticia');
    await press('Borrar de este teléfono y entrar');
    expect(api.link).toHaveBeenLastCalledWith('ana@ejemplo.mx', 'ficticia', { discardLocal: true, carryLocal: false });
    api.link.mockClear();
    await press('Seguir sin cuenta');
    expect(api.link).not.toHaveBeenCalled();
    expect(api.finishWelcome).toHaveBeenCalledTimes(3);
  });

  it('la contraseña olvidada lleva el correo ya escrito y, al enviarse, solo queda «Listo»', async () => {
    await toForm();
    await press('Olvidé mi contraseña');
    await press('Enviarme el enlace');
    expect(api.sendPasswordReset).toHaveBeenCalledWith('ana@ejemplo.mx');
    expect(ui.notices).toEqual(['Enlace enviado.']);
    expect(ui.buttons.has('Enviarme el enlace')).toBe(false);
    await press('Listo');
    expect(ui.sheets.size).toBe(0);
  });
});
