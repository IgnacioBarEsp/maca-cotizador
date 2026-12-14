// Re-revisión nube #49, Q-b: el paso real de «Ya la mandé» en la pantalla de la tarjeta de un Ramo especial guarda la
// lista que la tarjeta mostró. Monta QuoteShareScreen, toca el renglón y lee lo guardado. Datos ficticios.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { editDraft, loadQuotes, openScratchQuote, saveClient, saveDraft, scratchCardList } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import { QuoteShareScreen } from './QuoteShareScreen';

const taps = vi.hoisted(() => new Map<string, () => void>());

vi.mock('react-native', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    AppState: { addEventListener: () => ({ remove() {} }) }, Image: () => null, Platform: { OS: 'web' },
    StyleSheet: { create: (styles: object) => styles, hairlineWidth: 1 }, Text: block, TextInput: () => null, View: block,
  };
});
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('../platform/haptics', () => ({ successHaptic() {} }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('../platform/share', () => ({ onShareSheetOpen() {}, prepareQuoteImage: async () => null, shareQuoteText: async () => 'shared' }));
vi.mock('./art', () => ({ Icon: () => null }));
vi.mock('./OrderKit', () => ({ webWriteStyle: {} }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false, gaveUp: false }) }));
vi.mock('./textScale', () => ({ cappedSize: (size: number) => size, LARGE_TEXT: 1.5, ONE_LINE_MAX_SCALE: 1.2, useTextScale: () => 1 }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  const empty = () => null;
  return {
    BackBar: empty, Body: block, Button: empty, Notice: block, Row: block, TextAction: empty, Title: block, useBack: empty,
    scalableSize: (size: number) => size,
    Screen: ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
    Tap: ({ children, accessibilityLabel, onPress }: { children?: ReactNode; accessibilityLabel?: string; onPress?: () => void }) => {
      if (accessibilityLabel && onPress) taps.set(accessibilityLabel, onPress);
      return createElement('div', { 'aria-label': accessibilityLabel }, children);
    },
  };
});

const base = { seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, unitsPerPackage: 1 };

describe('enviar un Ramo especial desde la pantalla de la tarjeta (#49)', () => {
  it('«Ya la mandé» guarda la lista que mostró la tarjeta, también la escrita a mano', async () => {
    const store = new MemoryRecordStore();
    let nextId = 0;
    const newId = () => `id-${++nextId}`;
    const deps: CatalogDeps = {
      store,
      engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
      author: 'uid-ficticio', now: () => new Date().toISOString(), newId,
    };
    const rose = await saveMaterial(deps, null, { ...base, name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000 });
    const catalog = await loadCatalog(deps.store);
    const client = await saveClient(deps, null, { name: 'Clienta ficticia', channel: 'whatsapp', phone: '', notes: '' });
    if (client.status !== 'saved') throw new Error('sin clienta');
    const saved = await saveDraft(deps, editDraft(openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }]), { clientId: client.id }));
    const written = 'Doce rosas ficticias\nCon follaje';
    expect(written).not.toBe(scratchCardList(saved.lines));

    const writes: Promise<unknown>[] = [];
    const api = {
      phase: 'lista', catalog, quoteData: null, orderData: null, conflicts: [], failed: [], message: '', session: null,
      setMessage() {},
      change: (task: (deps: CatalogDeps) => Promise<unknown>) => {
        const write = task(deps);
        writes.push(write);
        return write;
      },
    } as unknown as SessionApi;
    taps.clear();
    renderToStaticMarkup(createElement(QuoteShareScreen, {
      api, quote: saved, description: written, onChangeDescription() {}, photoKey: null, backLabel: 'Ramo especial',
      onBack() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {},
    }));
    const sentElsewhere = taps.get('Ya la mandé');
    expect(sentElsewhere).toBeTypeOf('function');
    sentElsewhere!();
    expect(writes).toHaveLength(1);
    await writes[0];
    expect((await loadQuotes(deps.store)).quotes[0]).toMatchObject({ id: saved.id, status: 'enviada', shareDescription: written });
  });
});
