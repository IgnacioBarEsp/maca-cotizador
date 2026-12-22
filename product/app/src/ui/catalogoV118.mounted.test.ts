import { act, createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ useWindowDimensions: () => ({ width: 1024, height: 800 }) }));

import type { ModelRecord, MaterialRecord, ModelInput } from '../catalog/repository';
import type { HomeData117 } from './quoteHome117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import { formatStockKey541 } from '../../../shared/src/domain/shelf117';
import type { ShelfRow541 } from '../order/purchaseTypes117';
import { fromModel117 } from '../../../shared/src/domain/bouquet-size117';
import { CountShelf117 } from './CountShelf117.web';
import { Purchases117 } from './Purchases117.web';
import { Materials117 } from './Materials117.web';
import { BouquetEdit117 } from './BouquetEdit117.web';
import { Bouquets117 } from './Bouquets117.web';
import { changeStock541 } from '../order/purchases117';
import type { OrderRecord } from '../order/repository';
import type { Source541 } from '../order/purchaseTypes117';
import {
  allByTag,
  byTestId,
  byText,
  change,
  click,
  propsOf,
  settle,
  webScreen,
  type WebNode,
} from '../test/webDom';

const screen = webScreen();

function row(patch: Partial<ShelfRow541> & { key: string; name: string }): ShelfRow541 {
  return {
    unit: 'tallo',
    pack: 1,
    total: 0,
    held: 0,
    available: 0,
    required: 0,
    need: 0,
    token: `tok-${patch.name}`,
    orders: [],
    ...patch,
  };
}

async function submitForm(root: WebNode): Promise<void> {
  const form = allByTag(root, 'form')[0];
  if (!form) throw new Error('No hay formulario.');
  const props = propsOf(form);
  await act(async () => {
    props?.onSubmit?.({ preventDefault() {} });
  });
  await settle();
}

const line = (materialId: string, qty: string) => ({ materialId, measure: 'unidad' as const, qty, alternatives: [] });

const material: MaterialRecord = {
  id: 'm-rosa',
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  packagePriceCents: 1000,
  unitsPerPackage: 1,
  seasonPriceCents: null,
  applyFactor: true,
  synonyms: [],
  notes: null,
  photoKey: null,
  active: true,
  createdBy: 'f',
  createdAt: '2026-12-01T00:00:00Z',
};

const baseModel: ModelRecord = {
  id: 'r-1',
  name: 'Ramo ficticio',
  description: null,
  recipe: [line('m-rosa', '1')],
  variants: [{ id: 'v-grande', label: 'Grande', multiplier: '1', recipe117: [line('m-rosa', '2')] }],
  sizeName: 'Chico',
  active: true,
  photoKey: null,
  createdBy: 'f',
  createdAt: '2026-12-01T00:00:00Z',
};

function photosStub(): PrivatePhotos117 {
  return {
    pick: vi.fn(async () => ({ cancelled: true })) as never,
    stage: vi.fn(() => 'photo-key'),
    preview: vi.fn(async () => null),
    prepare: vi.fn(() => new Map()),
    retain: vi.fn(),
    clear: vi.fn(),
  };
}

function portOf(models: readonly ModelRecord[] = [baseModel]) {
  const factors = [{ id: 'f100', label: '100 %', multiplier: '2.6', isBase: true }];
  const supplies = new Map([['m-rosa', { ...material }]]);
  const data: HomeData117 = {
    sessionKey: 'scope',
    dateLabel: 'hoy',
    save: 'local',
    feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
    bouquets: models.map((model) => fromModel117(model)),
    factors,
    season: false,
    supplies: supplies as never,
    photos: new Map(),
  };
  return {
    models,
    items: [material],
    data,
    photos: photosStub(),
    canEdit: true,
    newId: vi.fn(() => 'nuevo-id'),
    save: vi.fn(async (_base: ModelRecord | null, _input: ModelInput) => 'r-1'),
    favorite: vi.fn(async () => undefined),
    leaveRef: { current: null as (() => void) | null },
  };
}

describe('En el taller (CountShelf117) montado', () => {
  it('agrupa pedidos y lo demás, habilita solo con cambios y envía un solo Change541', async () => {
    const rosaKey = formatStockKey541('m-rosa', 'tallo')!;
    const cintaKey = formatStockKey541('m-cinta', 'pieza')!;
    const rows = [
      row({ key: rosaKey, name: 'Rosa ficticia', total: 1, available: 1, required: 2, need: 1 }),
      row({ key: cintaKey, name: 'Cinta ficticia', unit: 'pieza', total: 5, available: 5 }),
    ];
    const submit = vi.fn();
    await screen.mount(() => createElement(CountShelf117, { rows, close: vi.fn(), submit }));
    expect(screen.container.querySelector('[aria-label="Para tus pedidos"]')?.textContent).toContain('Para tus pedidos');
    expect(screen.container.querySelector('[aria-label="Lo demás"]')?.textContent).toContain('Lo demás');
    const button = byTestId(screen.container, 'buy-submit')!;
    expect(propsOf(button)?.disabled).toBe(true);
    expect(button.textContent).toBe('Guardar cambios');
    const inputs = screen.container.querySelectorAll('[data-testid="buy-count"]') as WebNode[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0]?.getAttribute('aria-label')).toBe('Rosa ficticia · tallo');
    await change(inputs[0]!, '4');
    expect(byTestId(screen.container, 'buy-submit')?.textContent).toBe('Guardar 1 cambio');
    expect(propsOf(byTestId(screen.container, 'buy-submit')!)?.disabled).toBe(false);
    await submitForm(screen.container);
    expect(submit).toHaveBeenCalledWith({ kind: 'count', values: [{ key: rosaKey, total: 400 }] });
  });

  it('valida con mensaje, enfoca el dato inválido y conserva lo demás', async () => {
    const rosaKey = formatStockKey541('m-rosa', 'tallo')!;
    const rows = [row({ key: rosaKey, name: 'Rosa ficticia', total: 1, available: 1 })];
    const submit = vi.fn();
    await screen.mount(() => createElement(CountShelf117, { rows, close: vi.fn(), submit }));
    const input = byTestId(screen.container, 'buy-count')!;
    await change(input, 'mucho');
    expect(input.getAttribute('aria-invalid')).toBeDefined();
    expect(byTestId(screen.container, 'buy-submit')?.textContent).toBe('Guardar 1 cambio');
    await submitForm(screen.container);
    expect(submit).not.toHaveBeenCalled();
    expect(byText(screen.container, 'Usa una cantidad entre 0 y 99,999, con hasta dos decimales.')?.getAttribute('role')).toBe('alert');
    expect(screen.focusLog.at(-1)?.getAttribute('data-testid')).toBe('buy-count');
  });

  it('en modo fila única oculta el buscador y respeta la pausa #615 de presentaciones', async () => {
    const presentationKey = formatStockKey541('m-rosa', 'tallo', 'p1')!;
    const rows = [
      row({ key: presentationKey, name: 'Rosa · Grande', total: 2, available: 2 }),
      row({ key: formatStockKey541('m-rosa', 'tallo')!, name: 'Rosa legada', total: 1, available: 1 }),
    ];
    const previous = process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117;
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 = 'true';
    try {
      await screen.mount(() => createElement(CountShelf117, {
        rows, close: vi.fn(), submit: vi.fn(), single: true, items: [material],
      }));
      expect(byTestId(screen.container, 'buy-search')).toBeNull();
      expect(byTestId(screen.container, 'stock-dialog-hold-notice')?.textContent).toContain('solo lectura por la pausa');
      const inputs = screen.container.querySelectorAll('[data-testid="buy-count"]') as WebNode[];
      expect(propsOf(inputs[0]!)?.disabled).toBe(true);
      expect(propsOf(inputs[1]!)?.disabled ?? false).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117;
      else process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 = previous;
    }
  });
});

describe('Editar ramo (BouquetEdit117) montado', () => {
  it('renombra y añade tamaño en la misma tarjeta; ocultar se deshace y nunca deja cero visibles', async () => {
    const port = portOf();
    await screen.mount(() => createElement(BouquetEdit117, {
      port, base: baseModel, sizeId: null, close: vi.fn(), saved: vi.fn(),
    }));
    expect(byTestId(screen.container, 'model-size-0')?.textContent).toContain('Chico');
    expect(byTestId(screen.container, 'model-size-1')?.textContent).toContain('Grande');

    await click(byTestId(screen.container, 'model-rename')!);
    expect(propsOf(byTestId(screen.container, 'model-size-text')!)?.value).toBe('Chico');
    await change(byTestId(screen.container, 'model-size-text')!, 'Temporal');
    await click(byTestId(screen.container, 'model-size-apply')!);
    expect(byTestId(screen.container, 'model-size-0')?.textContent).toContain('Temporal');

    await click(byTestId(screen.container, 'model-add-size')!);
    await change(byTestId(screen.container, 'model-size-text')!, 'Jumbo');
    await click(byTestId(screen.container, 'model-size-apply')!);
    expect(byTestId(screen.container, 'model-size-2')?.textContent).toContain('Jumbo');

    await click(byTestId(screen.container, 'model-size-0')!);
    await click(byTestId(screen.container, 'model-hide-size')!);
    expect(byTestId(screen.container, 'model-size-0')?.className).toContain('k18-off');
    expect(byText(screen.container, 'Oculto')).toBeTruthy();
    await click(byTestId(screen.container, 'model-undo')!);
    expect(byTestId(screen.container, 'model-size-0')?.className).not.toContain('k18-off');

    await click(byTestId(screen.container, 'model-hide-size')!);
    await click(byTestId(screen.container, 'model-size-2')!);
    await click(byTestId(screen.container, 'model-hide-size')!);
    await click(byTestId(screen.container, 'model-size-1')!);
    await click(byTestId(screen.container, 'model-hide-size')!);
    expect(screen.container.querySelector('#err')?.textContent).toContain('Siempre queda una talla a la venta.');
    expect(byTestId(screen.container, 'model-size-1')?.className).not.toContain('k18-off');
  });

  it('guarda sizes118 con la base oculta y conserva receta y variantes', async () => {
    const port = portOf();
    const saved = vi.fn();
    await screen.mount(() => createElement(BouquetEdit117, {
      port, base: baseModel, sizeId: null, close: vi.fn(), saved,
    }));
    await click(byTestId(screen.container, 'model-hide-size')!);
    await click(byTestId(screen.container, 'model-save')!);
    await settle();
    expect(port.save).toHaveBeenCalledTimes(1);
    const input = vi.mocked(port.save).mock.calls[0]?.[1] as unknown as {
      recipe: unknown; variants: Array<{ id: string; sizes118?: unknown; recipe117?: unknown }>; sizeName: string;
    };
    expect(input.recipe).toEqual([line('m-rosa', '1')]);
    expect(input.sizeName).toBe('Chico');
    expect(input.variants[0]?.id).toBe('v-grande');
    expect(input.variants[0]?.recipe117).toEqual([line('m-rosa', '2')]);
    expect(input.variants[0]?.sizes118).toEqual({ version: 1, hidden: [{ kind: 'base' }] });
    expect(saved).toHaveBeenCalledWith('r-1', null);
  });

  it('el panel de flores sigue abierto al sumar, resalta al cerrar y devuelve el foco', async () => {
    const port = portOf();
    await screen.mount(() => createElement(BouquetEdit117, {
      port, base: baseModel, sizeId: null, close: vi.fn(), saved: vi.fn(),
    }));
    await click(byTestId(screen.container, 'model-add-line')!);
    expect(screen.container.querySelector('#k18-panel')).toBeTruthy();
    const choice = byTestId(screen.container, 'model-add-choice-m-rosa-base')!;
    await click(choice);
    expect(screen.container.querySelector('#k18-panel')).toBeTruthy();
    expect(propsOf(byTestId(screen.container, 'model-qty-0')!)?.value).toBe('2');
    expect(byTestId(screen.container, 'model-add-done')?.textContent).toBe('Listo');
    await click(byTestId(screen.container, 'model-add-done')!);
    expect(screen.container.querySelector('#k18-panel')).toBeNull();
    expect(screen.focusLog.at(-1)?.getAttribute('data-testid')).toBe('model-add-line');
  });

  it('descartar pide confirmación y devuelve el foco al cancelar', async () => {
    const port = portOf();
    const close = vi.fn();
    await screen.mount(() => createElement(BouquetEdit117, {
      port, base: baseModel, sizeId: null, close, saved: vi.fn(),
    }));
    const back = byTestId(screen.container, 'model-back')!;
    back.focus();
    await click(back);
    expect(byTestId(screen.container, 'model-confirm-discard')).toBeTruthy();
    const cancel = byText(screen.container, 'Cancelar', 'button')!;
    await click(cancel);
    await settle();
    expect(close).not.toHaveBeenCalled();
    expect(screen.focusLog.at(-1)).toBe(back);
    await click(back);
    await click(byTestId(screen.container, 'model-confirm-discard')!);
    expect(close).toHaveBeenCalledTimes(1);
  });
});

describe('Compras (Purchases117) y Flores e insumos (Materials117) montados', () => {
  it('Compras marca y desmarca con Deshacer y restaura el modo de descuento anterior', async () => {
    const order: OrderRecord = {
      id: 'o1', quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Pedido ficticio',
      folio: 'D1-0001', folioReview: false, itemsCents: 3000, shippingCents: 0, totalCents: 3000,
      state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-12-20',
      shiftId: null, deliveryTime: null, createdAt: '2026-12-20T08:00:00.000Z', createdBy: 'u1',
      pending: false, practice: false, fields: {} as never,
      lines: [{
        type: 'material', measure: 'unidad', qty: '3', packagePriceCents: 1000, unitsPerPackage: 1,
        applyFactor: false, materialId: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', seasonApplied: false,
      }],
    };
    let current: Source541 = {
      orders: [order],
      items: [material],
      stock: { v: 1, modes: [], counts: [[Date.parse('2026-12-20T00:00:00.000Z'), 'm-rosa|tallo', 0]], bought: [] },
      raw: null,
    };
    const save = vi.fn(async (base: Source541, change: Parameters<typeof changeStock541>[1]) => {
      const next = changeStock541(base, change, Date.parse('2026-12-20T12:00:00.000Z'), false);
      current = { ...base, stock: next };
      return current;
    });
    await screen.mount(() => createElement(Purchases117, {
      today: '2026-12-20', canEdit: true, load: async () => current, save,
      back: vi.fn(), stock: vi.fn(), openOrder: vi.fn(),
    }));
    await settle(20);
    expect(byTestId(screen.container, 'buy-page')?.className).toContain('ck118');
    const check = byTestId(screen.container, 'buy-check')!;
    expect(check).toBeTruthy();
    await act(async () => {
      propsOf(check)?.onChange?.({ currentTarget: { ...check, checked: true }, target: { ...check, checked: true } });
    });
    await settle(20);
    expect(save).toHaveBeenCalledWith(expect.anything(), { kind: 'mark', token: expect.any(String), on: true });
    expect(byTestId(screen.container, 'buy-undo')).toBeTruthy();
    await click(byTestId(screen.container, 'buy-undo')!);
    await settle(20);
    expect(save).toHaveBeenLastCalledWith(expect.anything(), { kind: 'mark', token: expect.any(String), on: false });

    const mode = byTestId(screen.container, 'buy-mode')!;
    expect(propsOf(mode)?.value).toBe('Al entregar');
    await change(mode, 'Manual');
    await settle(20);
    expect(save).toHaveBeenLastCalledWith(expect.anything(), { kind: 'mode', mode: 'Manual' });
    await click(byTestId(screen.container, 'buy-undo')!);
    await settle(20);
    expect(save).toHaveBeenLastCalledWith(expect.anything(), { kind: 'mode', mode: 'Al entregar' });
  });

  it('Flores e insumos filtra por tipo, muestra cubeta y abre la ficha con dibujo y temporada', async () => {
    const insumo: MaterialRecord = {
      ...material,
      id: 'm-cinta', name: 'Cinta ficticia', kind: 'insumo', recipeUnit: 'pieza', packagePriceCents: 500,
      unitsPerPackage: 1, photoKey: null,
    };
    const source: Source541 = {
      orders: [],
      items: [material, insumo],
      stock: {
        v: 1,
        modes: [],
        counts: [[Date.parse('2026-12-20T00:00:00.000Z'), 'm-rosa|tallo', 100]],
        bought: [],
      },
      raw: null,
    };
    await screen.mount(() => createElement(Materials117, {
      items: [material, insumo],
      save: vi.fn(async () => undefined),
      back: vi.fn(),
      purchase: vi.fn(),
      today: '2026-12-20',
      sheet: null,
      loadStock: async () => source,
    }));
    await settle(20);
    const rows = screen.container.querySelectorAll('[data-testid="stock-row"]') as WebNode[];
    expect(rows.length).toBeGreaterThanOrEqual(2);
    const rosa = rows.find((node) => node.getAttribute('data-material-id') === 'm-rosa')!;
    expect(rosa.getAttribute('data-cub')).not.toBe('-');
    expect(rosa.getAttribute('aria-label')).toContain('Costo por revisar');
    expect(rosa.getAttribute('aria-label')).toContain('en el taller 1 tallo');
    expect(rosa.getAttribute('data-cub')).toBe('llena');
    expect(byTestId(screen.container, 'stock-bucket')).toBeTruthy();

    await click(byTestId(screen.container, 'stock-filter-insumo')!);
    const filtered = screen.container.querySelectorAll('[data-testid="stock-row"]') as WebNode[];
    expect(filtered.map((node) => node.getAttribute('data-material-id'))).toEqual(['m-cinta']);

    await click(filtered[0]!);
    expect(byTestId(screen.container, 'stock-icon')).toBeTruthy();
    expect(byTestId(screen.container, 'stock-color')).toBeTruthy();
    expect(byTestId(screen.container, 'stock-synonyms')).toBeTruthy();
    expect(byTestId(screen.container, 'stock-notes')).toBeTruthy();
    expect(byTestId(screen.container, 'stock-season')).toBeTruthy();
  });
});

describe('Administrar ramos (Bouquets117) montado', () => {
  it('muestra tarjetas con forma de foto y tamaños ocultos; la ficha avisa y no cotiza el oculto', async () => {
    const hiddenModel: ModelRecord = {
      ...baseModel,
      variants: [{
        ...baseModel.variants[0]!,
        sizes118: { version: 1, hidden: [{ kind: 'variant', id: 'v-grande' }] },
      }],
    };
    const port = portOf([hiddenModel]);
    const quote = vi.fn();
    await screen.mount(() => createElement(Bouquets117, {
      port, back: vi.fn(), quote, pending: vi.fn(), stock: vi.fn(),
    }));
    expect(screen.container.querySelector('.k18--photo-frame')).toBeTruthy();
    const card = byTestId(screen.container, 'home-card-0')!;
    expect(card.getAttribute('aria-label')).toContain('Ramo ficticio,');
    expect(card.textContent).toContain('1 tamaño · 1 oculto');
    expect(byTestId(screen.container, 'home-all')?.getAttribute('aria-checked')).toBe('true');

    const fav = screen.container.querySelector('[aria-label="Favorito Ramo ficticio"]') as WebNode;
    await click(fav);
    expect(port.favorite).toHaveBeenCalledTimes(1);

    await click(card);
    expect(byTestId(screen.container, 'bouquet-edit')).toBeTruthy();
    expect(byTestId(screen.container, 'bouquet-size-0')).toBeTruthy();
    const hiddenSize = byTestId(screen.container, 'bouquet-size-1')!;
    await click(hiddenSize);
    expect(screen.container.querySelector('.k18-aviso')?.textContent).toContain('Grande está oculto.');
    expect(propsOf(byTestId(screen.container, 'bouquet-quote')!)?.disabled).toBe(true);
    await click(byTestId(screen.container, 'bouquet-size-0')!);
    expect(propsOf(byTestId(screen.container, 'bouquet-quote')!)?.disabled).toBe(false);
  });
});
