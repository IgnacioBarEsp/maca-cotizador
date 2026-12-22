import { act, createElement, type ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_ERRORS } from '../order/accountProfile117';
import { CLIENT_PORTRAIT_MAX_BYTES, canonicalInstagram117, clientInstagram117, clientPortrait117, portraitProblem117 } from '../quote/clientTypes117';
import type { ClientRecord } from '../quote/repository';
import { allByTag, byTestId, byText, change, click, propsOf, settle, webScreen } from '../test/webDom';
import { ClientForm117 } from './ClientForm117.web';

const avatar = vi.hoisted(() => ({ fileToAvatar: vi.fn() }));
vi.mock('../order/accountProfile117', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../order/accountProfile117')>();
  return { ...actual, fileToAvatar: avatar.fileToAvatar };
});

const screen = webScreen();
type FormProps = ComponentProps<typeof ClientForm117>;
type ExtraRecord = ClientRecord & { portrait117?: string | null; instagramHandle117?: string | null };

const jpeg = (bytes = 120): string => `data:image/jpeg;base64,${'A'.repeat(Math.ceil(bytes / 3) * 4)}`;
const imgSrc = (root: ReturnType<typeof byTestId>): string | null => {
  const img = root?.querySelector('img') as { getAttribute?: (name: string) => string | null; src?: string } | null | undefined;
  return img?.getAttribute?.('src') ?? img?.src ?? null;
};

function client(overrides: Partial<ExtraRecord> = {}): ExtraRecord {
  return {
    id: 'c1',
    name: 'Clienta Ficticia',
    phone: '+525550000142',
    channel: 'whatsapp',
    notes: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    portrait117: null,
    instagramHandle117: null,
    ...overrides,
  };
}

async function showForm(original: ClientRecord | null, peopleOverrides: Partial<FormProps['people']> = {}) {
  const save = vi.fn().mockResolvedValue({ status: 'saved', id: original?.id ?? 'c-new' });
  const saved = vi.fn();
  const close = vi.fn();
  const people: FormProps['people'] = {
    clients: original ? [original] : [],
    orders: [],
    quotes: [],
    models: [],
    current: () => true,
    paired: async () => [],
    save: save as unknown as FormProps['people']['save'],
    ...peopleOverrides,
  };
  const requestCloseRef: { current: (() => void) | null } = { current: null };
  await screen.mount(() => createElement(ClientForm117, { people, original, seed: '', close, saved, requestCloseRef }));
  await settle();
  return { save, saved, close, requestCloseRef };
}

async function submitForm() {
  const form = allByTag(screen.container, 'form')[0];
  if (!form) throw new Error('No está el formulario.');
  const submit = propsOf(form)?.onSubmit as ((event: { preventDefault: () => void }) => void) | undefined;
  await act(async () => { submit?.({ preventDefault() {} }); });
  await settle();
}

describe('ClientForm117 · P-131 retrato y canal Instagram', () => {
  beforeEach(() => {
    avatar.fileToAvatar.mockReset();
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  it('añade, cambia, quita y deshace antes de guardar con foco y aviso vivo', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const original = jpeg(120);
    const replacement = jpeg(180);
    avatar.fileToAvatar.mockResolvedValue(replacement);
    const { save } = await showForm(client({ portrait117: original }));
    expect(imgSrc(byTestId(screen.container, 'client-portrait'))).toBe(original);

    await click(byTestId(screen.container, 'client-photo-remove')!);
    expect(imgSrc(byTestId(screen.container, 'client-portrait'))).toBeNull();
    expect(byTestId(screen.container, 'client-photo-status')?.textContent).toBe('Foto retirada. Guarda la ficha para confirmar.');
    const undo = byTestId(screen.container, 'client-photo-undo');
    expect(undo).not.toBeNull();
    expect(screen.document.activeElement).toBe(undo);

    await click(undo!);
    expect(imgSrc(byTestId(screen.container, 'client-portrait'))).toBe(original);
    expect(byTestId(screen.container, 'client-photo-status')?.textContent).toBe('Foto recuperada. Guarda la ficha para confirmar.');
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-photo-action'));

    const input = byTestId(screen.container, 'client-portrait-file')!;
    input.files = [{ type: 'image/jpeg' }];
    await change(input, '');
    expect(avatar.fileToAvatar).toHaveBeenCalledWith({ type: 'image/jpeg' }, 12 * 1024);
    expect(imgSrc(byTestId(screen.container, 'client-portrait'))).toBe(replacement);
    expect(byTestId(screen.container, 'client-photo-status')?.textContent).toBe('Foto lista. Guarda la ficha para confirmar.');
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-photo-action'));
    expect(save).not.toHaveBeenCalled();
  });

  it('un rechazo del selector conserva la foto previa, devuelve el foco y explica el tope de 12 KB', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const previous = jpeg(120);
    avatar.fileToAvatar.mockRejectedValue(new Error(AVATAR_ERRORS.size));
    await showForm(client({ portrait117: previous }));
    const input = byTestId(screen.container, 'client-portrait-file')!;
    input.files = [{ type: 'image/jpeg' }];
    await change(input, '');
    await settle();
    expect(imgSrc(byTestId(screen.container, 'client-portrait'))).toBe(previous);
    expect(byTestId(screen.container, 'client-photo-error')?.textContent).toBe('No pude guardar la foto en 12 KB o menos. Prueba con otra.');
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-photo-action'));
  });

  it('guarda el retrato retirado y el Instagram canónico con la base leída; entrega la revisión posterior para deshacer', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const original = jpeg(120);
    const { save, saved } = await showForm(client({ channel: 'instagram', portrait117: original, instagramHandle117: 'maca.flor' }));
    const instagram = byTestId(screen.container, 'client-instagram');
    expect(instagram).not.toBeNull();
    expect(propsOf(instagram!)?.value).toBe('maca.flor');
    await change(instagram!, '@Maca_Flor');
    await click(byTestId(screen.container, 'client-photo-remove')!);
    await submitForm();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ name: 'Clienta Ficticia', phone: '+525550000142', channel: 'instagram', portrait117: null, instagramHandle117: 'maca_flor' }),
      expect.objectContaining({ portrait117: original, instagramHandle117: 'maca.flor' }),
    );
    expect(saved).toHaveBeenCalledTimes(1);
    expect(saved.mock.calls[0]?.[0]).toBe('c1');
    expect(saved.mock.calls[0]?.[1]).toBe('instagram');
    const undo = saved.mock.calls[0]?.[2];
    expect(undo?.photo).toBe(original);
    expect(undo?.base?.portrait117).toBeNull();
    expect(undo?.base?.instagramHandle117).toBe('maca_flor');
  });

  it('no inventa éxito con un Instagram inválido y no pide guardar nada', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const { save, saved } = await showForm(client({ channel: 'instagram' }));
    await change(byTestId(screen.container, 'client-instagram')!, 'no vale!!');
    await submitForm();
    expect(save).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(byText(screen.container, 'Revisa el usuario de Instagram.')).not.toBeNull();
  });

  it('con el indicador apagado no muestra retrato ni Instagram y conserva los campos existentes al guardar', async () => {
    const original = jpeg(120);
    const { save } = await showForm(client({ channel: 'instagram', portrait117: original, instagramHandle117: 'maca.flor' }));
    expect(byTestId(screen.container, 'client-portrait')).toBeNull();
    expect(byTestId(screen.container, 'client-photo-action')).toBeNull();
    expect(byTestId(screen.container, 'client-instagram')).toBeNull();
    await change(byTestId(screen.container, 'client-name')!, 'Clienta Ficticia Dos');
    await submitForm();
    expect(save).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ name: 'Clienta Ficticia Dos', portrait117: original, instagramHandle117: 'maca.flor' }),
      expect.objectContaining({ portrait117: original, instagramHandle117: 'maca.flor' }),
    );
  });

  it('salir con edición sucia usa el guard F-10 existente: seguir editando, descartar o guardar', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const { save, saved, close } = await showForm(client());
    await change(byTestId(screen.container, 'client-name')!, 'Clienta Cambiada');
    await click(byTestId(screen.container, 'client-form-close')!);
    const guard = byTestId(screen.container, 'client-leave')!;
    expect(guard.open).toBe(true);
    expect(byText(screen.container, '¿Guardar los cambios?')).not.toBeNull();
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-leave-stay'));
    await click(byTestId(screen.container, 'client-leave-stay')!);
    expect(guard.open).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(propsOf(byTestId(screen.container, 'client-name')!)?.value).toBe('Clienta Cambiada');
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-form-close'));

    await click(byTestId(screen.container, 'client-form-close')!);
    await click(byTestId(screen.container, 'client-leave-save')!);
    await settle();
    expect(save).toHaveBeenCalledTimes(1);
    expect(saved).toHaveBeenCalledTimes(1);

    const second = await showForm(client());
    await change(byTestId(screen.container, 'client-name')!, 'Otra Clienta');
    await click(byTestId(screen.container, 'client-form-close')!);
    await click(byTestId(screen.container, 'client-leave-discard')!);
    expect(second.save).not.toHaveBeenCalled();
    expect(second.close).toHaveBeenCalledTimes(1);
  });

  it('deja editar nombre o nota de una ficha legacy WhatsApp sin teléfono sin pedir contacto', async () => {
    const { save, saved } = await showForm(client({ channel: 'whatsapp', phone: null }));
    await change(byTestId(screen.container, 'client-name')!, 'Clienta Legacy Editada');
    await change(byTestId(screen.container, 'client-notes')!, 'Nota nueva');
    await submitForm();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ name: 'Clienta Legacy Editada', phone: '', channel: 'whatsapp', notes: 'Nota nueva' }),
      expect.anything(),
    );
    expect(saved).toHaveBeenCalledTimes(1);
  });

  it('exige teléfono en alta WhatsApp o Teléfono y lo deja opcional en los demás canales', async () => {
    const created = await showForm(null);
    await change(byTestId(screen.container, 'client-name')!, 'Nueva Ficticia');
    await submitForm();
    expect(created.save).not.toHaveBeenCalled();
    expect(byText(screen.container, 'El teléfono es obligatorio para WhatsApp y Teléfono.')).not.toBeNull();
    await change(byTestId(screen.container, 'client-channel')!, 'telefono');
    await submitForm();
    expect(created.save).not.toHaveBeenCalled();
    await change(byTestId(screen.container, 'client-channel')!, 'instagram');
    await submitForm();
    expect(created.save).toHaveBeenCalledWith(null, expect.objectContaining({ channel: 'instagram', phone: '' }), undefined);
    const second = await showForm(null);
    await change(byTestId(screen.container, 'client-name')!, 'Otra Ficticia');
    await change(byTestId(screen.container, 'client-phone')!, '55 0000 0199');
    await submitForm();
    expect(second.save).toHaveBeenCalledWith(null, expect.objectContaining({ channel: 'whatsapp', phone: '55 0000 0199' }), undefined);
  });

  it('ofrece cuatro canales nuevos y conserva plataforma o legacy al editar sin coerción', async () => {
    const created = await showForm(null);
    const select = byTestId(screen.container, 'client-channel')!;
    expect(select.tagName).toBe('SELECT');
    expect(select.options.map((option: { textContent?: string; value?: string }) => [option.value, option.textContent])).toEqual([
      ['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['visita', 'Mostrador'], ['telefono', 'Teléfono'],
    ]);
    expect(created.save).not.toHaveBeenCalled();
    for (const channel of ['plataforma', 'facebook', 'otro'] as const) {
      const legacy = await showForm(client({ channel, phone: null }));
      const legacySelect = byTestId(screen.container, 'client-channel')!;
      expect(legacySelect.options.map((option: { value?: string }) => option.value)).toContain(channel);
      await change(byTestId(screen.container, 'client-notes')!, `Nota ${channel}`);
      await submitForm();
      expect(legacy.save).toHaveBeenCalledWith('c1', expect.objectContaining({ channel, phone: '', notes: `Nota ${channel}` }), expect.anything());
    }
  });

  it('bloquea cambiar a WhatsApp o Teléfono sin teléfono en una ficha legacy', async () => {
    const { save } = await showForm(client({ channel: 'whatsapp', phone: null }));
    await change(byTestId(screen.container, 'client-channel')!, 'telefono');
    await submitForm();
    expect(save).not.toHaveBeenCalled();
    expect(byText(screen.container, 'El teléfono es obligatorio para WhatsApp y Teléfono.')).not.toBeNull();
  });
});

describe('clientTypes117 · retrato e Instagram de ficha', () => {
  it('solo acepta un JPEG inline de 12 KiB reales o menos y nunca una llave de KV', () => {
    const ok = jpeg(120);
    expect(clientPortrait117({ portrait117: ok })).toBe(ok);
    expect(clientPortrait117({ portrait117: jpeg(CLIENT_PORTRAIT_MAX_BYTES + 323) })).toBeNull();
    expect(clientPortrait117({ portrait117: 'kv:portrait-clienta' })).toBeNull();
    expect(portraitProblem117(ok)).toBeNull();
    expect(portraitProblem117(jpeg(CLIENT_PORTRAIT_MAX_BYTES + 323))).toMatch(/12 KB/);
  });

  it('canonicaliza usuario o enlace de perfil y solo confirma lo ya canónico', () => {
    expect(canonicalInstagram117(' @Maca_Flor ')).toBe('maca_flor');
    expect(canonicalInstagram117('instagram.com/maca.flor/')).toBe('maca.flor');
    expect(canonicalInstagram117('https://www.instagram.com/maca.flor/?igsh=ficticia')).toBe('maca.flor');
    expect(canonicalInstagram117('https://example.test/maca_flor')).toBeNull();
    expect(canonicalInstagram117('no vale!!')).toBeNull();
    expect(clientInstagram117({ instagramHandle117: 'maca.flor' })).toBe('maca.flor');
    expect(clientInstagram117({ instagramHandle117: '@Maca_Flor' })).toBeNull();
    expect(clientInstagram117({})).toBeNull();
  });
});
