import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { CatalogDeps } from '../catalog/repository';
import { readClientRelationships } from '../quote/clientRelationship';
import type { NewClientDraft } from '../quote/newClient';
import { clientInputOf, loadQuotes, saveClient } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import { NewClientSheet } from './NewClientSheet';

type Control = { label: string; disabled?: boolean; onPress: () => void };
const controls = vi.hoisted(() => new Map<string, Control>());
const modal = vi.hoisted(() => ({ close: null as (() => void) | null }));

vi.mock('react-native', () => {
  const block = ({ children }: { children: ReactNode }) => createElement('div', null, children);
  return {
    StyleSheet: { create: (styles: object) => styles }, Text: block, View: block, ScrollView: block, KeyboardAvoidingView: block,
    Modal: ({ children, onRequestClose }: { children: ReactNode; onRequestClose: () => void }) => { modal.close = onRequestClose; return children; },
    Platform: { OS: 'web' },
    TextInput: ({ value, accessibilityLabel, onSubmitEditing }: { value: string; accessibilityLabel: string; onSubmitEditing: () => void }) => {
      controls.set('Enter en ' + accessibilityLabel, { label: accessibilityLabel, onPress: onSubmitEditing });
      return createElement('input', { value, readOnly: true, 'aria-label': accessibilityLabel });
    },
  };
});
vi.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: { children: ReactNode }) => children }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, cappedSize: (size: number) => size }));
vi.mock('./OrderKit', () => ({ webWriteStyle: {} }));
vi.mock('./kit', () => {
  const control = ({ label, disabled, onPress }: Control) => {
    controls.set(label, { label, disabled, onPress });
    return createElement('button', { disabled }, label);
  };
  return {
    scalableSize: (size: number) => size, Button: control, TextAction: control, editableInputLine: {}, Notice: ({ children }: { children: ReactNode }) => createElement('p', null, children),
    Tap: ({ children, accessibilityLabel, onPress }: { children: ReactNode; accessibilityLabel: string; onPress: () => void }) => {
      controls.set(accessibilityLabel, { label: accessibilityLabel, onPress });
      return createElement('button', { 'aria-label': accessibilityLabel }, children);
    },
  };
});

async function taller() {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const deps: CatalogDeps = {
    store, newId, author: 'uid-ficticio', now: () => '2026-12-10T18:00:00.000Z',
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
  };
  const rosa = await saveClient(deps, null, { ...clientInputOf(), name: 'Rosa Linda Peña', phone: '55 0000 0142', notes: 'Nota ficticia' });
  if (rosa.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
  return { deps, rosaId: rosa.id, people: async () => (await loadQuotes(store)).clients };
}

describe('P-05 · hoja «Clienta nueva»', () => {
  beforeEach(() => { controls.clear(); modal.close = null; });

  async function open(values: Partial<NewClientDraft>, known = true) {
    const shop = await taller();
    const data = await loadQuotes(shop.deps.store);
    const change = vi.fn((action: (deps: CatalogDeps) => Promise<unknown>) => action(shop.deps));
    const onClose = vi.fn();
    const onOpen = vi.fn();
    const markup = renderToStaticMarkup(createElement(NewClientSheet, {
      api: { message: '', change } as unknown as SessionApi, clients: known ? data.clients : [],
      relationship: readClientRelationships(data, null), draft: { from: '', name: '', phone: '', ...values }, onDraft: vi.fn(), onClose, onOpen,
    }));
    const press = async (label: string) => { controls.get(label)!.onPress(); await new Promise((done) => setTimeout(done)); };
    return { ...shop, change, onClose, onOpen, markup, press };
  }

  it('cancelar, o cerrar con Atrás o Escape, no escribe nada', async () => {
    const sheet = await open({ name: 'Rosa Linda', phone: '55 0000 0199' });
    const before = await sheet.people();
    await sheet.press('Cancelar');
    modal.close!();
    expect(sheet.onClose).toHaveBeenCalledTimes(2);
    expect(sheet.change).not.toHaveBeenCalled();
    expect(await sheet.people()).toEqual(before);
  });

  it('solo «Guardar clienta» crea la ficha, con sus dos datos y una sola vez', async () => {
    const sheet = await open({ name: 'Rosa Linda', phone: '55 0000 0199' });
    void controls.get('Guardar clienta')!.onPress();
    await sheet.press('Guardar clienta');
    await vi.waitFor(() => expect(sheet.onOpen).toHaveBeenCalledTimes(1));
    const people = await sheet.people();
    expect(people).toHaveLength(2);
    const created = people.find(({ id }) => id === sheet.onOpen.mock.calls[0]![0]);
    expect(created).toMatchObject({ name: 'Rosa Linda', phone: '+525500000199', channel: 'whatsapp' });
  });

  it('un teléfono repetido nombra a su dueña con un dato y solo ofrece su ficha, sin crear otra', async () => {
    const sheet = await open({ name: 'Rosa Linda', phone: '(55) 0000-0142' });
    expect(sheet.markup).toContain('Ese teléfono es de');
    expect(sheet.markup).toContain('Rosa Linda Peña');
    expect(sheet.markup).not.toMatch(/\+52|Nota ficticia/);
    expect(controls.has('Guardar clienta')).toBe(false);
    await sheet.press('Enter en Teléfono');
    await sheet.press('Usar esa ficha');
    expect(sheet.onOpen).toHaveBeenCalledWith(sheet.rosaId);
    expect(sheet.change).not.toHaveBeenCalled();
    expect(await sheet.people()).toHaveLength(1);
  });

  it('un teléfono que sin el «+» es de alguien ofrece su ficha, y aún deja guardar un número de otro país', async () => {
    const sheet = await open({ name: 'Rosa Linda', phone: '+55 0000 0142' });
    expect(sheet.markup).toContain('Sin el «+», es el teléfono de');
    expect(sheet.markup).not.toMatch(/\+52|Nota ficticia/);
    await sheet.press('Sin el «+», es el teléfono de Rosa Linda Peña, abrir su ficha');
    expect(sheet.onOpen).toHaveBeenCalledWith(sheet.rosaId);
    expect(sheet.change).not.toHaveBeenCalled();
    expect(await sheet.people()).toHaveLength(1);
    await sheet.press('Guardar clienta');
    expect((await sheet.people()).map(({ phone }) => phone).sort()).toEqual(['+525500000142', '+5500000142']);
  });

  it('si la dueña del teléfono llega justo antes de guardar, tampoco se crea la repetida', async () => {
    const sheet = await open({ name: 'Rosa Linda', phone: '55 0000 0142' }, false);
    await sheet.press('Guardar clienta');
    expect(sheet.change).toHaveBeenCalledTimes(1);
    expect(sheet.onOpen).not.toHaveBeenCalled();
    expect(await sheet.people()).toHaveLength(1);
  });

  it('un nombre igual avisa y deja guardar', async () => {
    const sheet = await open({ name: 'rosa linda peña' });
    expect(sheet.markup).toContain('Ya está');
    expect(controls.get('Guardar clienta')!.disabled).toBe(false);
    await sheet.press('Ya está Rosa Linda Peña, abrir su ficha');
    expect(sheet.onOpen).toHaveBeenCalledWith(sheet.rosaId, true);
    expect(sheet.change).not.toHaveBeenCalled();
  });

  it('sin nombre o con el teléfono a medias no se escribe', async () => {
    await open({ phone: '55 0000 0199' });
    expect(controls.get('Guardar clienta')!.disabled).toBe(true);
    for (const phone of ['55 00', '0000 0142', '55 0000 014', '55 0000 01421']) {
      const half = await open({ name: 'Rosa Linda', phone });
      await half.press('Guardar clienta');
      expect(half.change, phone).not.toHaveBeenCalled();
      expect(await half.people()).toHaveLength(1);
      // The repository refuses it too, whoever calls it.
      await expect(saveClient(half.deps, null, { ...clientInputOf(), name: 'Rosa Linda', phone })).rejects.toThrow('Revisa el número de teléfono.');
      expect(await half.people()).toHaveLength(1);
    }
  });
});
