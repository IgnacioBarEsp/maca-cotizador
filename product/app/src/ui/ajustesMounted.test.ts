// Ajustes y sus pantallas montadas de verdad (#416, 5.2 y 5.3): react-dom/client sobre un DOM falso, manejadas como la
// florista. Los componentes del sistema son dobles que guardan sus props por etiqueta; los precios, las reglas, los avisos
// y la cuenta son los de verdad. Datos ficticios.
import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => {
  const kinds = ['rows', 'buttons', 'fields', 'switches', 'segments', 'sheets', 'confirms', 'notices', 'chips', 'empties'] as const;
  const maps = Object.fromEntries(kinds.map((kind) => [kind, new Map<string, Record<string, any>>()])) as Record<(typeof kinds)[number], Map<string, Record<string, any>>>;
  return {
    ...maps, order: [] as string[], texts: [] as string[], leave: null as Record<string, any> | null,
    toasts: [] as { text: string; onUndo?: () => void }[], platform: { sounds: true, passphrase: true },
    reset() { for (const kind of kinds) maps[kind].clear(); this.texts = []; this.order = []; },
  };
});
const read = vi.hoisted(() => {
  const textOf = (children: unknown): string => Array.isArray(children) ? children.map(textOf).join('')
    : children == null || typeof children === 'boolean' ? '' : typeof children === 'object' ? textOf((children as { props?: { children?: unknown } }).props?.children) : String(children);
  // Los espacios que no parten renglón se leen como espacios.
  const plain = (text: unknown) => String(text).replace(/ /g, ' ');
  return { textOf, plain };
});

vi.mock('react-native', async () => {
  const { createElement: h, Fragment } = await import('react');
  const box = ({ children }: Props) => h(Fragment, null, children);
  return {
    Platform: { OS: 'android' }, AppState: { addEventListener: () => ({ remove() {} }) }, StyleSheet: { create: <T,>(styles: T) => styles, absoluteFill: {}, hairlineWidth: 1 }, AccessibilityInfo: { setAccessibilityFocus() {} },
    findNodeHandle: () => null, Linking: { openURL: async () => undefined }, View: box, ScrollView: box, Pressable: box, TextInput: () => null,
    Text: ({ children }: Props) => { const text = read.plain(read.textOf(children)); ui.texts.push(text); ui.order.push(text); return null; },
  };
});
vi.mock('lucide-react-native', () => ({ Plus: () => null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'nuevo-ficticio', getRandomBytes: () => new Uint8Array(16) }));
vi.mock('../platform/sounds', () => ({ get soundsSupported() { return ui.platform.sounds; }, playSound() {} }));
vi.mock('../platform/store', () => ({ get usesPassphrase() { return ui.platform.passphrase; }, openScratchStore: vi.fn(), storageLine: 'Tus datos están en este teléfono.' }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));
vi.mock('./UndoLine', () => ({ UndoLine: (props: Props) => { ui.texts.push(props.text); return null; }, useControlFocus: () => ({ control: () => undefined, focus() {} }) }));
vi.mock('./MaxSecuritySheet', () => ({ MaxSecuritySheet: () => null }));
vi.mock('./back', async (original) => ({ ...(await original<object>()), useBack() {} }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }), reduced: true, scheme: 'dia' }) }));
vi.mock('./system/Toast', () => ({ useReserveToastSpace: () => () => undefined, useToast: () => ({ show: (request: { text: string; onUndo?: () => void }) => ui.toasts.push(request) }) }));
vi.mock('./system/TopBar', () => ({ TopBar: () => null }));
vi.mock('./system/Skeleton', () => ({ SkeletonRows: () => null }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notices.set(props.text, props); ui.order.push(props.text); return null; } }));
vi.mock('./system/EmptyState', () => ({ EmptyState: (props: Props) => { ui.empties.set(props.title, props); return null; } }));
vi.mock('./system/ListRow', () => ({ ListRow: (props: Props) => { const title = read.plain(props.title); ui.rows.set(title, props); ui.order.push(title); return null; } }));
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); ui.order.push(props.label); return null; } }));
vi.mock('./system/Chips', () => ({ Chip: (props: Props) => { ui.chips.set(props.label, props); return null; }, Segmented: (props: Props) => { ui.segments.set(props.label, props); return null; } }));
vi.mock('./system/TextField', () => ({ SystemField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('./system/CredentialField', () => ({ CredentialField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('./system/Switch', () => ({ SystemSwitch: (props: Props) => { ui.switches.set(props.label, props); ui.order.push(props.label); return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment, useEffect, useRef } = await import('react');
  return { SystemSheet: (props: Props) => {
    const was = useRef(false);
    useEffect(() => { if (was.current && !props.open) props.onClosed?.(); was.current = props.open; }, [props.open]);
    if (!props.open) return null;
    ui.sheets.set(props.title, props);
    return h(Fragment, null, props.children, props.footer);
  } };
});
vi.mock('./system/ConfirmSheet', () => ({ ConfirmSheet: (props: Props) => { if (props.open) ui.confirms.set(props.question, props); return null; } }));
vi.mock('./system/LeaveSheet', () => ({ LeaveSheet: (props: Props) => { ui.leave = props.open ? props : null; return null; } }));
vi.mock('../catalog/repository', async (original) => ({ ...(await original<typeof import('../catalog/repository')>()), saveFactors: vi.fn(async () => undefined) }));

import { readCatalog, saveFactors, type Catalog, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { DEFAULT_PREFERENCES } from '../platform/preferences-store';
import type { SessionApi } from '../shell/useSession';
import { createSpecialDatesStore, SPECIAL_DATES_STATE_KEY, withSpecialDate } from '../specialDates/dates';
import { AjustesScreen } from './AjustesScreen';
import { ChangePasswordScreen } from './ChangePasswordScreen';
import { DeviceScreen } from './DeviceScreen';
import { FechasScreen } from './FechasScreen';
import { fakeScreen } from './mountedDom';
import { PEOPLE_COPY, PeopleScreen } from './PeopleSection';
import { PreferencesScreen } from './PreferencesScreen';
import { QuoteRulesScreen } from './QuoteRulesScreen';
import { SavedScreen } from './SavedScreen';
import { SeasonResultsScreen } from './SeasonResultsScreen';
import { SettingsScreen } from './SettingsScreen';
import { SWITCH_COPY } from './switchCopy';

const save = vi.mocked(saveFactors);
const { factors, pricing } = readCatalog([]);
const rose: MaterialRecord = {
  id: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 3,
  seasonPriceCents: null, applyFactor: true, active: true, notes: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};
const luna: ModelRecord = {
  id: 'r-luna', name: 'Ramo Luna ficticio', recipe: [{ materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] }],
  variants: [], active: true, description: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};
const catalog: Catalog = { materials: [rose], models: [luna], factors, pricing, settingsEditable: true };
const deps = { deps: 'ficticios' };
const apiOf = (extra: object = {}) => ({
  phase: 'lista', message: '', busy: false, session: { linkedCode: 'TALLER-FICTICIO', dataScope: 'ficticio', author: 'u1' }, report: { state: 'synced', pushed: 0, pending: 0 }, pending: 0,
  catalog, quoteData: { quotes: [], clients: [], validDays: 3, depositPercent: 50 }, orderData: null, failed: [], conflicts: [], recovered: [], erasingFailed: new Map(), parked: [], people: [],
  account: { uid: 'u1', name: 'Ana Ficticia', role: 'admin', permissions: [] }, accountNote: '', localPrompt: null, switchPrompt: null,
  lastPull: { subscribe: () => () => undefined, get: () => null, getSnapshot: () => null }, preferences: { ...DEFAULT_PREFERENCES, vibration: true, sounds: true, reminders: true, motion: 'sistema' },
  remindersAvailable: true, remindersSupported: true, reminderStatus: 'ready', specialDatesSupported: true, specialDates: { enabled: false, dates: [] }, specialDateReminderStatus: 'ready', maxSecurity: false,
  setMessage: vi.fn(), clearAccountNote: vi.fn(), clearLocalPrompt: vi.fn(), clearSwitchPrompt: vi.fn(), loadPeople: vi.fn(async () => undefined), sync: vi.fn(),
  change: vi.fn(async (task: (value: unknown) => unknown) => task(deps)), ...extra,
}) as unknown as SessionApi;
const back = { backLabel: 'Ajustes', onBack() {} };

const { mount, redraw, unmount } = fakeScreen(() => ui.reset());
beforeEach(() => { vi.clearAllMocks(); ui.toasts = []; ui.leave = null; ui.platform = { sounds: true, passphrase: true }; });

async function tap(props: Props | undefined, what: string) {
  if (!props) throw new Error(`No está «${what}».`);
  if (props.disabled) throw new Error(`«${what}» está apagado.`);
  await act(async () => { await props.onPress(); });
  await redraw();
}
const button = (label: string) => tap(ui.buttons.get(label), label);
const row = (label: string) => tap(ui.rows.get(label), label);
async function write(label: string, text: string) {
  const field = ui.fields.get(label);
  if (!field) throw new Error(`No está el campo «${label}».`);
  await act(async () => { field.onChangeText(text); });
  await redraw();
}
async function flip(label: string, value: boolean) {
  const control = ui.switches.get(label);
  if (!control) throw new Error(`No está el interruptor «${label}».`);
  await act(async () => { await control.onChange(value); });
  await redraw();
}

describe('Ajustes', () => {
  const open = vi.fn();
  const show = (api: SessionApi) => mount(() => createElement(AjustesScreen, { api, ...back, onOpen: open }));

  it('son renglones con su dato; los precios, con los nombres de las floristas', async () => {
    await show(apiOf());
    expect([...ui.rows.keys()]).toEqual(['Precios', 'Reglas de cotización', 'Envíos', 'Avisos', 'Resultados de temporada', 'Cuenta', 'Ayuda']);
    expect(read.plain(ui.rows.get('Precios')?.meta)).toBe('100 %, 80 % y 75 %');
    expect(ui.rows.get('Cuenta')?.meta).toBe('Ana Ficticia · Administradora');
    await row('Envíos');
    expect(open).toHaveBeenCalledWith('Envios');
  });

  it('el guardado solo habla cuando hay algo que resolver, y lleva a Guardado', async () => {
    await show(apiOf());
    expect(ui.notices.size).toBe(0);
    await show(apiOf({ report: { state: 'needs_password', pushed: 0, pending: 1 }, pending: 1 }));
    const [notice] = [...ui.notices.values()];
    await act(async () => { notice!.action.onPress(); });
    expect(open).toHaveBeenCalledWith('Guardado');
  });
});

describe('Precios', () => {
  const on = { dirty: vi.fn(), stay: vi.fn(), leave: vi.fn(), promo: vi.fn() };
  let leaving = false;
  beforeEach(() => { leaving = false; });
  const show = (api = apiOf(), promo: { key: string; name: string } | null = null) => mount(() => createElement(SettingsScreen, {
    api, ...back, promo, onPromoUsed: on.promo, onOpenAccount() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave,
  }));

  it('cada precio dice en cuánto se vende un ramo suyo y cuánto deja', async () => {
    await show();
    expect([...ui.rows.keys()]).toEqual(['100 %', '80 %', '75 %']);
    expect(ui.texts).toContain('Ejemplo con «Ramo Luna ficticio», que te cuesta $300.00.');
    expect(ui.rows.get('80 %')).toMatchObject({ value: '$540.00', meta: 'Costo ×1.8 · ganas $240.00' });
  });

  it('cambiar un número lo guarda en su hoja, con lo que había al abrirla, y conserva los demás', async () => {
    await show();
    await row('100 %');
    await write('Costo multiplicado por', '2,8');
    expect(ui.texts).toContain('«Ramo Luna ficticio» te cuesta $300.00. Lo vendes en $840.00 y ganas $540.00.');
    await button('Guardar');
    expect(save).toHaveBeenCalledTimes(1);
    const [, next, rules, seen] = save.mock.calls[0]!;
    expect(next!.prices.find(({ isBase }) => isBase)).toMatchObject({ multiplier: '2.8' });
    expect(next!.prices.map(({ id }) => id)).toEqual(pricing.prices.map(({ id }) => id));
    expect(rules).toEqual({});
    expect(seen).toBe(pricing);
    expect(ui.sheets.size).toBe(0);
  });

  it('un número que no sirve o un nombre repetido apaga «Guardar» y dice por qué', async () => {
    await show();
    await button('Agregar precio');
    expect(ui.buttons.get('Guardar')).toMatchObject({ disabled: true, reason: 'Escribe cómo se llama el precio.' });
    await write('Nombre', '80 %');
    await write('Costo multiplicado por', '2');
    expect(ui.buttons.get('Guardar')?.reason).toBe('Ya tienes un precio «80 %».');
    await write('Nombre', 'Mayoreo');
    await write('Costo multiplicado por', 'mucho');
    expect(ui.buttons.get('Guardar')?.reason).toBe('Escribe un número, como 2.6.');
    await write('Costo multiplicado por', '1.5');
    await button('Guardar');
    expect(save.mock.calls[0]![1]!.prices).toContainEqual(expect.objectContaining({ id: 'nuevo-ficticio', label: 'Mayoreo', multiplier: '1.5' }));
  });

  it('dos precios en el mismo número no se guardan, y el aviso dice los nombres que ella ve', async () => {
    await show();
    await row('80 %');
    await write('Costo multiplicado por', '1.75');
    expect(ui.buttons.get('Guardar')?.disabled).toBe(true);
    expect(read.plain(ui.buttons.get('Guardar')?.reason)).toBe('«80 %» y «75 %» quedaron en el mismo ×1.75. Cambia uno o quita uno para guardar.');
  });

  it('dos toques seguidos en «Guardar» guardan una vez; si falla, la hoja se queda con lo escrito', async () => {
    const change = vi.fn(async () => null);
    await show(apiOf({ change }));
    await row('100 %');
    await write('Costo multiplicado por', '3');
    const press = ui.buttons.get('Guardar')!.onPress;
    await act(async () => { press(); press(); });
    await redraw();
    expect(change).toHaveBeenCalledTimes(1);
    expect(ui.sheets.has('Editar precio')).toBe(true);
    expect(ui.fields.get('Costo multiplicado por')?.value).toBe('3');
  });

  it('quitar un precio se deshace; el primero no se quita', async () => {
    await show();
    await row('100 %');
    expect(ui.buttons.has('Quitar precio')).toBe(false);
    await act(async () => { ui.sheets.get('Editar precio')!.onClose(); });
    await redraw();
    await row('80 %');
    await button('Quitar precio');
    expect(save.mock.calls[0]![1]!.prices).toHaveLength(2);
    expect(read.plain(ui.toasts[0]?.text)).toBe('Quitaste «80 %».');
    expect(ui.toasts[0]?.onUndo).toBeTypeOf('function');
  });

  it('el aviso de una fecha abre su promoción escrita, sin guardarla', async () => {
    await show(apiOf(), { key: 'k1', name: 'Día de las Madres' });
    expect(ui.sheets.has('Precio nuevo')).toBe(true);
    expect(ui.fields.get('Nombre')?.value).toContain('Día de las Madres');
    expect(on.promo).toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('sin cuenta se leen, con una línea que dice cómo cambiarlos', async () => {
    await show(apiOf({ catalog: { ...catalog, settingsEditable: false } }));
    expect(ui.notices.get('Entra con tu cuenta para cambiar tus precios.')?.action.label).toBe('Entrar');
    expect(ui.buttons.has('Agregar precio')).toBe(false);
    expect(ui.rows.get('100 %')?.onPress).toBeUndefined();
  });

  it('salir con una revisión a medias pregunta antes de perderla', async () => {
    leaving = true;
    await show();
    ui.confirms.get('¿Salir sin guardar los precios?')!.onConfirm();
    expect(on.leave).toHaveBeenCalled();
  });
});

describe('Reglas de cotización', () => {
  const on = { dirty: vi.fn(), stay: vi.fn(), leave: vi.fn() };
  let leaving = false;
  beforeEach(() => { leaving = false; });
  const show = (api = apiOf()) => mount(() => createElement(QuoteRulesScreen, { api, ...back, onOpenAccount() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave }));

  it('guarda solo lo que cambió, dentro de sus límites', async () => {
    await show();
    expect(ui.buttons.get('Guardar')?.disabled).toBe(true);
    await write('Vigencia de una cotización', '61');
    expect(ui.fields.get('Vigencia de una cotización')?.error).toBe('Escribe de 1 a 60 días.');
    expect(ui.buttons.get('Guardar')?.disabled).toBe(true);
    await write('Vigencia de una cotización', '5');
    expect(on.dirty).toHaveBeenLastCalledWith(true);
    await button('Guardar');
    expect(save).toHaveBeenCalledWith(deps, undefined, { quoteValidDays: 5, depositPercent: undefined });
    expect(ui.toasts.map(({ text }) => text)).toEqual(['Guardé tus reglas.']);
  });

  it('salir con cambios ofrece guardar: si guarda, sale; si falla, se queda', async () => {
    const change = vi.fn(async (): Promise<boolean | null> => null);
    await show(apiOf({ change }));
    await write('Anticipo para apartar', '40');
    leaving = true;
    await redraw();
    await act(async () => { await ui.leave!.onSave(); });
    expect(on.stay).toHaveBeenCalled();
    expect(on.leave).not.toHaveBeenCalled();
    change.mockResolvedValueOnce(true);
    await act(async () => { await ui.leave!.onSave(); });
    expect(on.leave).toHaveBeenCalledTimes(1);
  });
});

describe('Avisos y fechas', () => {
  const dates = [{ id: 'a', name: 'Fecha uno ficticia', month: 12, day: 25 }, { id: 'b', name: 'Fecha dos ficticia', month: 12, day: 26, off: true }];
  const openDates = vi.fn();
  const show = (api: SessionApi) => mount(() => createElement(PreferencesScreen, { api, ...back, onOpenDates: openDates }));

  it('las fechas fuertes son un solo interruptor; la lista está detrás de su renglón', async () => {
    const toggleSpecialDates = vi.fn(async () => undefined);
    await show(apiOf({ toggleSpecialDates, specialDates: { enabled: false, dates } }));
    expect([...ui.switches.keys()]).toEqual(['Avisos de pedidos', 'Avisarme antes de fechas fuertes', 'Vibración', 'Sonidos', 'Reducir movimiento', 'Máxima seguridad']);
    expect(ui.rows.has('Tus fechas')).toBe(false);
    await flip('Avisarme antes de fechas fuertes', true);
    expect(toggleSpecialDates).toHaveBeenCalledWith(true);
    await show(apiOf({ specialDates: { enabled: true, dates } }));
    expect(ui.rows.get('Tus fechas')?.meta).toBe('1 con aviso');
    expect(ui.order).not.toContain('Fecha uno ficticia');
    await row('Tus fechas');
    expect(openDates).toHaveBeenCalled();
  });

  it('«Sonidos» y «Reducir movimiento» se guardan en el teléfono', async () => {
    const savePhonePreferences = vi.fn(async () => undefined);
    await show(apiOf({ savePhonePreferences }));
    expect(ui.switches.get('Sonidos')).toMatchObject({ value: true, disabled: false });
    await flip('Sonidos', false);
    await flip('Reducir movimiento', true);
    expect(savePhonePreferences.mock.calls).toEqual([[{ sounds: false }], [{ motion: 'reducido' }]]);
  });

  it('lo que aquí no se puede queda apagado y dice por qué', async () => {
    ui.platform.sounds = false;
    await show(apiOf({ remindersAvailable: false, remindersSupported: false }));
    expect(ui.switches.get('Sonidos')).toMatchObject({ value: false, disabled: true, hint: 'Solo en la app del teléfono' });
    expect(ui.switches.get('Avisos de pedidos')).toMatchObject({ value: false, disabled: true, hint: 'Solo en la app del teléfono' });
    await show(apiOf({ remindersAvailable: false }));
    expect(ui.switches.get('Avisos de pedidos')).toMatchObject({ disabled: true, hint: 'Entra con tu cuenta para recibirlos' });
  });

  it.each([[true, 'Clave al abrir y tras 5 minutos sin uso'], [false, 'Huella o PIN al abrir y tras 5 minutos fuera']])('«Máxima seguridad» dice qué protege (clave: %s)', async (passphrase, hint) => {
    ui.platform.passphrase = passphrase;
    await show(apiOf());
    expect(ui.switches.get('Máxima seguridad')).toMatchObject({ value: false, hint: 'Quien abra MACA aquí ve todo lo que guardas' });
    await show(apiOf({ maxSecurity: true }));
    expect(ui.switches.get('Máxima seguridad')).toMatchObject({ value: true, hint });
  });

  it('una fecha dice su día, encendida o no; quitar una propia se deshace', async () => {
    const own = { id: 'c', name: 'Aniversario ficticio', month: 3, day: 4, custom: true };
    const removeSpecialDate = vi.fn(async () => undefined);
    const bringBackSpecialDate = vi.fn(async () => true);
    const api = apiOf({ specialDates: { enabled: true, dates: [...dates, own] }, removeSpecialDate, bringBackSpecialDate });
    await mount(() => createElement(FechasScreen, { api, ...back }));
    expect(ui.rows.get('Fecha uno ficticia')).toMatchObject({ meta: '25 de diciembre', value: undefined });
    expect(ui.rows.get('Fecha dos ficticia')).toMatchObject({ meta: '26 de diciembre', value: 'Sin aviso' });
    await row('Aniversario ficticio');
    await button('Quitar fecha');
    expect(removeSpecialDate).toHaveBeenCalledWith('c');
    await act(async () => { ui.toasts[0]!.onUndo!(); });
    expect(bringBackSpecialDate).toHaveBeenCalledWith(expect.objectContaining({ id: 'c' }));
  });

  it.each([true, false])('guarda el nombre, día y aviso juntos (aviso encendido: %s)', async (on) => {
    const before = { ...dates[0]!, ...(on ? { off: true } : {}) };
    let saved = JSON.stringify({ version: 2, enabled: true, dates: [before] });
    const read = async (key: string) => key === SPECIAL_DATES_STATE_KEY ? saved : null;
    const writeDate = vi.fn(async (_key: string, json: string) => { saved = json; });
    const store = createSpecialDatesStore({ read, write: writeDate });
    await store.load();
    const api = apiOf({
      saveSpecialDate: (date: typeof before) => store.save((current) => withSpecialDate(current, date)),
    });
    await mount(() => createElement(FechasScreen, { api: { ...api, specialDates: store.getSnapshot() }, ...back }));
    await row(before.name);
    await write('Nombre', 'Fecha corregida ficticia');
    await write('Día', '28 de diciembre');
    await flip('Avisarme de esta fecha', on);
    expect(writeDate).not.toHaveBeenCalled();

    writeDate.mockRejectedValueOnce(new Error('Escritura interrumpida'));
    await button('Guardar');
    expect(writeDate).toHaveBeenCalledTimes(1);
    expect(JSON.parse(saved).dates).toEqual([before]);
    expect(store.getSnapshot().dates.find(({ id }) => id === before.id)).toEqual(before);
    expect(ui.fields.get('Nombre')?.value).toBe('Fecha corregida ficticia');
    expect(ui.switches.get('Avisarme de esta fecha')?.value).toBe(on);
    expect(ui.notices.has('No pude guardar el cambio. Vuelve a intentarlo.')).toBe(true);

    await button('Guardar');
    expect(writeDate).toHaveBeenCalledTimes(2);
    expect(ui.sheets.has('Cambiar fecha')).toBe(false);
    const reopened = createSpecialDatesStore({ read, write: writeDate });
    await reopened.load();
    expect(reopened.getSnapshot().dates.find(({ id }) => id === before.id)).toEqual({
      id: before.id, name: 'Fecha corregida ficticia', month: 12, day: 28, ...(!on ? { off: true } : {}),
    });
  });

  it('una fecha nueva sin nombre o con un día que no existe dice qué falta en su campo', async () => {
    const saveSpecialDate = vi.fn(async () => undefined);
    const api = apiOf({ specialDates: { enabled: true, dates }, saveSpecialDate });
    await mount(() => createElement(FechasScreen, { api, ...back }));
    await button('Agregar fecha');
    await button('Guardar');
    expect(ui.fields.get('Nombre')?.error).toBe('Escribe un nombre para la fecha.');
    await write('Nombre', 'Fecha nueva ficticia');
    await write('Día', '31 de febrero');
    await button('Guardar');
    expect(ui.fields.get('Día')?.error).toBeTruthy();
    expect(saveSpecialDate).not.toHaveBeenCalled();
    await write('Día', '15 de mayo');
    await button('Guardar');
    expect(saveSpecialDate).toHaveBeenCalledWith(expect.objectContaining({ name: 'Fecha nueva ficticia', month: 5, day: 15, custom: true }));
  });
});

describe('Resultados de temporada', () => {
  // Ficticio: 14 de diciembre de 2026; la última temporada que empezó es el Día de las Madres.
  const today = new Date('2026-12-14T18:00:00Z');
  const order = (id: string, deliveryDate: string, state: string, totalCents: number) => ({ id, folio: `D1-${id}`, description: `Ramo ficticio ${id}`, deliveryDate, state, totalCents, practice: false });
  const orders = [order('1', '2026-05-09', 'entregado', 150000), order('2', '2026-05-10', 'pendiente_anticipo', 80000), order('3', '2026-02-14', 'entregado', 99000)];
  const on = { open: vi.fn(), quote: vi.fn() };
  const show = (list: object[]) => {
    const api = apiOf({ orderData: { orders: list } });
    return mount(() => createElement(SeasonResultsScreen, { api, today, ...back, onOpen: on.open, onQuote: on.quote }));
  };

  it('dice lo vendido, los pedidos por estado y las cotizaciones, sin tiempos (D-052); una fila abre sus pedidos', async () => {
    await show(orders);
    expect(ui.texts).toEqual(expect.arrayContaining(['Entregas del 1 al 10 de mayo', 'Vendido', '$1,500.00', '1 pedido', 'Pedidos', 'Cotizaciones aceptadas']));
    expect(ui.order.join(' ')).not.toMatch(/minuto|segundo|cronómetro/i);
    await row('Entregados');
    expect([...ui.rows.keys()]).toEqual(['Ramo ficticio 1']);
    await row('Ramo ficticio 1');
    expect(on.open).toHaveBeenCalledWith('1');
  });

  it('otra temporada es un toque; «Otras fechas» pide dos días y dice cuál falta', async () => {
    await show(orders);
    expect(ui.chips.get('Día de las Madres')).toMatchObject({ role: 'radio', selected: true });
    await tap(ui.chips.get('San Valentín'), 'San Valentín');
    expect(ui.texts).toContain('$990.00');
    await tap(ui.chips.get('Otras fechas'), 'Otras fechas');
    await write('Entregas desde', 'febrero');
    await write('Hasta', '3 de marzo');
    await button('Ver resultados');
    expect(ui.fields.get('Entregas desde')?.error).toBeTruthy();
    await write('Entregas desde', '20 de febrero');
    await button('Ver resultados');
    expect(ui.sheets.size).toBe(0);
    expect(ui.texts).toContain('Entregas del 20 de febrero al 3 de marzo');
  });

  it('sin pedidos ofrece «Cotizar un ramo»', async () => {
    await show([]);
    expect(ui.texts).not.toContain('Vendido');
    ui.empties.get('Sin pedidos en estas fechas')!.action.onPress();
    expect(on.quote).toHaveBeenCalled();
  });
});

describe('Cuenta', () => {
  const open = { people: vi.fn(), password: vi.fn(), saved: vi.fn(), seen: vi.fn() };
  let notice: string | undefined;
  beforeEach(() => { notice = undefined; });
  const show = (api: SessionApi) => mount(() => createElement(DeviceScreen, {
    api, ...back, notice, onNoticeSeen: open.seen, onOpenPeople: open.people, onOpenPassword: open.password, onOpenSaved: open.saved,
  }));
  const out = { session: { linkedCode: null }, report: null, account: null };

  it('dentro: quién es, qué puede, qué no, y sus renglones; «Personas» solo para una administradora', async () => {
    await show(apiOf());
    expect(ui.texts).toEqual(expect.arrayContaining(['Ana Ficticia', 'Administradora: cambia todo y aprueba personas.']));
    expect([...ui.rows.keys()]).toEqual([PEOPLE_COPY.heading, 'Guardado', 'Cambiar contraseña', 'Cambiar de cuenta', 'Cerrar sesión']);
    await show(apiOf({ session: { linkedCode: 'TALLER-FICTICIO', dataScope: 'ficticio', author: 'u3' }, account: { uid: 'u3', name: 'Berta Ficticia', role: 'colaboradora', permissions: ['pedidos'] } }));
    expect(ui.texts).toEqual(expect.arrayContaining(['Berta Ficticia', 'Colaboradora: cotiza, registra clientas y cambia pedidos y pagos.', 'Catálogo, precios y reglas los cambia una administradora.']));
    expect(ui.rows.has(PEOPLE_COPY.heading)).toBe(false);
  });

  it('no muestra la cuenta de otra sesión cuando session.author cambió', async () => {
    await show(apiOf({ session: { linkedCode: 'TALLER-FICTICIO', dataScope: 'ficticio', author: 'otra-cuenta' } }));
    expect(ui.texts).toContain('Tu cuenta');
    expect(ui.texts).not.toContain('Ana Ficticia');
    expect(ui.rows.has(PEOPLE_COPY.heading)).toBe(false);
  });

  it('no muestra la cuenta de la sesión cuando falta session.author', async () => {
    await show(apiOf({ session: { linkedCode: 'TALLER-FICTICIO', dataScope: 'ficticio' } }));
    expect(ui.texts).toContain('Tu cuenta');
    expect(ui.texts).not.toContain('Ana Ficticia');
    expect(ui.rows.has(PEOPLE_COPY.heading)).toBe(false);
  });

  it('sin cuenta: una tarea a la vez y una sola línea de ayuda; nada de borrar ni de personas', async () => {
    await show(apiOf(out));
    expect(ui.texts.filter((text) => text.startsWith('Sin cuenta, lo que guardes se queda solo en este teléfono'))).toHaveLength(1);
    expect([...ui.fields.keys()]).toEqual(['Correo de tu cuenta', 'Contraseña']);
    expect(ui.buttons.has('Borrar mi cuenta')).toBe(false);
    expect(ui.rows.size).toBe(0);
    await act(async () => { ui.segments.get('¿Ya tienes cuenta?')!.onChange('crear'); });
    await redraw();
    expect([...ui.fields.keys()]).toEqual(['Tu nombre', 'Correo', 'Contraseña', 'Repite la contraseña']);
    expect(ui.texts).toContain('Una administradora aprueba tu cuenta y elige qué puedes cambiar.');
  });

  it('el aviso va debajo del botón que lo produjo, una sola vez', async () => {
    await show(apiOf({ ...out, message: 'No pude entrar ficticio.' }));
    expect(ui.order.indexOf('No pude entrar ficticio.')).toBe(ui.order.indexOf('Entrar con mi cuenta') + 1);
    expect(ui.order.filter((text) => text === 'No pude entrar ficticio.')).toHaveLength(1);
  });

  it('una contraseña débil dice la regla en su campo y no manda nada', async () => {
    const register = vi.fn(async () => true);
    const api = apiOf({ ...out, register });
    await show(api);
    await act(async () => { ui.segments.get('¿Ya tienes cuenta?')!.onChange('crear'); });
    await redraw();
    await write('Tu nombre', 'Ana Ficticia');
    await write('Correo', 'ana@ejemplo.test');
    await write('Contraseña', 'corta');
    await write('Repite la contraseña', 'corta');
    await button('Crear cuenta y pedir acceso');
    expect(ui.fields.get('Contraseña')?.error).toBeTruthy();
    expect(register).not.toHaveBeenCalled();
  });

  it('al volver de cambiar la contraseña lo dice en un aviso, una vez', async () => {
    notice = 'Cambiaste tu contraseña.';
    await show(apiOf());
    expect(ui.toasts.map(({ text }) => text)).toEqual(['Cambiaste tu contraseña.']);
    expect(open.seen).toHaveBeenCalledTimes(1);
  });

  it('una decisión de cuenta que esta pantalla no pidió se cierra sola (#262)', async () => {
    const clearSwitchPrompt = vi.fn();
    await show(apiOf({ ...out, clearSwitchPrompt, switchPrompt: { account: 'a•••@ejemplo.test', needsEmail: false, unsent: '1 pedido' } }));
    expect(clearSwitchPrompt).toHaveBeenCalled();
    expect(ui.buttons.has(SWITCH_COPY.keep)).toBe(false);
    expect(ui.buttons.has('Entrar con mi cuenta')).toBe(true);
  });

  it('lo que dejó otra cuenta pide la contraseña de esa cuenta antes de borrarse, y pregunta', async () => {
    const discardParked = vi.fn(async () => true);
    const api = apiOf({ discardParked, parked: [{ uid: 'otra', account: 'b•••@ejemplo.test', needsEmail: true, parkedAt: '2026-12-13T18:00:00Z', unsent: '1 pedido', onlyLost: false }] });
    await show(api);
    await button(SWITCH_COPY.parkedOpen);
    const erase = () => [...ui.buttons.values()].find(({ destructive, label }) => destructive && label !== 'Borrar mi cuenta')!;
    expect(erase().disabled).toBe(true);
    await write(SWITCH_COPY.parkedEmail, 'berta@ejemplo.test');
    await write(SWITCH_COPY.parkedPassword, 'clave-ficticia');
    await tap(erase(), 'borrar');
    expect(discardParked).not.toHaveBeenCalled();
    await act(async () => { [...ui.confirms.values()][0]!.onConfirm(); });
    expect(discardParked).toHaveBeenCalledWith('otra', 'clave-ficticia', 'berta@ejemplo.test');
  });
});

describe('Guardado, Personas y Contraseña', () => {
  const on = { account: vi.fn(), prices: vi.fn(), quote: vi.fn() };
  const saved = (api: SessionApi) => mount(() => createElement(SavedScreen, { api, ...back, onOpenQuote: on.quote, onOpenPrices: on.prices, onOpenAccount: on.account }));

  it('con cuenta ofrece guardar ahora; sin cuenta, entrar', async () => {
    const sync = vi.fn();
    await saved(apiOf({ sync }));
    await button('Guardar todo ahora');
    expect(sync).toHaveBeenCalled();
    await saved(apiOf({ session: { linkedCode: null }, report: null }));
    expect(ui.buttons.has('Guardar todo ahora')).toBe(false);
    await button('Entrar con mi cuenta');
    expect(on.account).toHaveBeenCalled();
  });

  it('lo que perdió la cuenta se quita con la cuenta del toque, y solo al salir (#262)', async () => {
    const entry = { entity: 'client', id: 'c1', label: 'Ficha «Clienta ficticia»', detail: ['Teléfono ficticio'], personal: true };
    const hideRecovered = vi.fn();
    const dismissRecovered = vi.fn();
    const api = apiOf({ recovered: [entry], hideRecovered, dismissRecovered });
    await saved(api);
    expect(ui.texts).toContain('Ficha «Clienta ficticia»');
    await button('Ya lo capturé');
    expect(hideRecovered).not.toHaveBeenCalled();
    await unmount();
    expect(hideRecovered).toHaveBeenCalledWith('client', 'c1', 'ficticio');
    expect(dismissRecovered).not.toHaveBeenCalled();
  });

  it('una solicitud avisa que el correo no está confirmado antes de «Aprobar»; rechazar pregunta', async () => {
    const changePerson = vi.fn(async () => true);
    const dora = { uid: 'u4', name: 'Dora Ficticia', email: 'dora@ejemplo.test', emailVerified: false, role: 'colaboradora', status: 'pendiente', permissions: [], requestedAt: '2026-12-13T18:00:00Z' };
    const api = apiOf({ people: [dora], changePerson });
    await mount(() => createElement(PeopleScreen, { api, ...back }));
    await row('Dora Ficticia');
    expect(ui.order.indexOf(PEOPLE_COPY.unverified)).toBeGreaterThan(-1);
    expect(ui.order.indexOf(PEOPLE_COPY.unverified)).toBeLessThan(ui.order.indexOf('Aprobar'));
    await button('Rechazar');
    expect(changePerson).not.toHaveBeenCalled();
    await act(async () => { ui.confirms.get('¿Rechazar a Dora Ficticia?')!.onConfirm(); });
    expect(changePerson).toHaveBeenCalledWith('u4', { action: 'rechazar' });
  });

  it('cambiar la contraseña manda una vez y termina; un error se queda en su campo', async () => {
    const onDone = vi.fn();
    const onChange = vi.fn(async () => ({ ok: false, field: 'current', message: 'Esa no es tu contraseña actual.' }) as never);
    await mount(() => createElement(ChangePasswordScreen, { ...back, onChange, onDone }));
    await button('Cambiar contraseña');
    expect(onChange).not.toHaveBeenCalled();
    await write('Contraseña actual', 'anterior-ficticia-1');
    await write('Contraseña nueva', 'ramo-ficticio-2026');
    await write('Repite la contraseña nueva', 'ramo-ficticio-2026');
    await button('Cambiar contraseña');
    expect(ui.fields.get('Contraseña actual')?.error).toBe('Esa no es tu contraseña actual.');
    expect(onDone).not.toHaveBeenCalled();
    onChange.mockResolvedValueOnce({ ok: true } as never);
    const press = ui.buttons.get('Cambiar contraseña')!.onPress;
    await act(async () => { press(); press(); });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
