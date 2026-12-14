// «Ramo especial» (#49) dibujada: el pie con temporada y la marca de una cantidad que no se puede leer. Datos ficticios.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import { SpecialScreen } from './SpecialScreen';

vi.mock('react-native', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return { Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles }, Text: block, View: block };
});
vi.mock('expo-crypto', () => ({}));
vi.mock('./textScale', () => ({ cappedSize: (size: number) => size, ONE_LINE_MAX_SCALE: 1.2 }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  const empty = () => null;
  return {
    BackBar: empty, Body: block, Empty: block, Notice: block, SearchBox: empty, Title: block, useBack: empty,
    Screen: ({ children, footer }: { children: ReactNode; footer: ReactNode }) => createElement('div', null, children, footer),
    RecipeRow: ({ name, stepper }: { name: string; stepper: ReactNode }) => createElement('div', null, name, stepper),
    Stepper: ({ name, value, invalid }: { name: string; value: string; invalid?: boolean }) =>
      createElement('input', { 'aria-label': name, value, readOnly: true, 'aria-invalid': invalid ? 'true' : 'false' }),
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) => createElement('div', { 'aria-label': accessibilityLabel }, children),
  };
});

const base = { seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, unitsPerPackage: 1 };

// Lirio $10.00 el tallo, $20.00 en temporada, y eucalipto $4.00 la varita (×2.6 de la precarga).
async function fixture() {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  const deps: CatalogDeps = {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio', now: () => '2026-12-11T10:00:00.000Z', newId,
  };
  const lily = await saveMaterial(deps, null, { ...base, name: 'Lirio ficticio', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000, seasonPriceCents: 2000 });
  const leaf = await saveMaterial(deps, null, { ...base, name: 'Eucalipto ficticio', kind: 'follaje', recipeUnit: 'varita', packagePriceCents: 400 });
  const catalog = await loadCatalog(deps.store);
  return { catalog, lily, leaf };
}

function render(catalog: Awaited<ReturnType<typeof loadCatalog>>, picks: { materialId: string; qty: string }[], extra: { budgetCents?: number | null; useSeasonPrices?: boolean } = {}) {
  const api = { phase: 'lista', catalog, message: '' } as unknown as SessionApi;
  return renderToStaticMarkup(createElement(SpecialScreen, {
    api, picks, query: '', budgetCents: extra.budgetCents ?? null, useSeasonPrices: extra.useSeasonPrices, backLabel: 'Cotizar',
    onChangePicks() {}, onChangeQuery() {}, onBack() {}, onNext() {},
  }));
}

describe('Ramo especial dibujada (#49)', () => {
  // Re-revisión nube #49, m-N2: con temporada encendida en el borrador abierto, el pie y el saldo suman como el editor.
  it('con temporada en el borrador, el pie y «Quedan/Te pasas» usan el precio de temporada', async () => {
    const { catalog, lily } = await fixture();
    const picks = [{ materialId: lily.id, qty: '10' }];
    const season = render(catalog, picks, { budgetCents: 30000, useSeasonPrices: true });
    expect(season).toContain('Seguir con $520.00 al 100 %');
    expect(season).toContain('Te pasas $220.00');
    const normal = render(catalog, picks, { budgetCents: 30000 });
    expect(normal).toContain('Seguir con $260.00 al 100 %');
    expect(normal).toContain('Quedan $40.00');
  });

  // Re-revisión nube #49, m-N3: una cantidad que no se puede leer se veía en el cuadro, no contaba y no se marcaba.
  it('marca el cuadro de una cantidad que no cuenta, y no marca la que se está escribiendo ni el 0', async () => {
    const { catalog, lily, leaf } = await fixture();
    const marked = (qty: string) => {
      const markup = render(catalog, [{ materialId: lily.id, qty }, { materialId: leaf.id, qty: '1' }]);
      return markup.match(/aria-label="Lirio ficticio"[^>]*aria-invalid="(true|false)"/)?.[1];
    };
    for (const qty of ['1.23456789', '1234567890', 'abc', '-1', '1,5']) expect(marked(qty), qty).toBe('true');
    for (const qty of ['', '0', '0.', '.', '.5', '5.', '0.5', '12']) expect(marked(qty), qty).toBe('false');
  });
});
