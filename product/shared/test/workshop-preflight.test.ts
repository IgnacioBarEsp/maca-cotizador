import { describe, expect, it } from 'vitest';
import { planWorkshopPreflight } from '../src/domain/workshop-preflight';

const WS = 'ws-a';
const OTHER_WS = 'ws-b';
const VERSION = 'v1';

const hash = (value: number): string => value.toString(16).padStart(64, '0');

const H = {
  material: hash(1),
  presentation: hash(2),
  recipe: hash(3),
  bouquet: hash(4),
  photo: hash(5),
  changed: hash(6),
} as const;

type ItemId = 'mat-1' | 'bou-1' | 'pres-1' | 'pho-1' | 'rec-1';

const DEST: Record<ItemId, string> = {
  'mat-1': 'dst-m',
  'bou-1': 'dst-b',
  'pres-1': 'dst-p',
  'pho-1': 'dst-ph',
  'rec-1': 'dst-r',
};

const ITEM_HASH: Record<ItemId, string> = {
  'mat-1': H.material,
  'bou-1': H.bouquet,
  'pres-1': H.presentation,
  'pho-1': H.photo,
  'rec-1': H.recipe,
};

const FULL_ORDER: readonly ItemId[] = ['mat-1', 'pres-1', 'bou-1', 'rec-1', 'pho-1'];

type InventoryFixture = {
  workshop: string;
  version: string;
  sourceId: string;
  targetId: string;
  digest: string;
};
type ReceiptFixture = InventoryFixture;

type ItemFixture = {
  id: string;
  kind: string;
  hash: string;
  dependencies: Record<string, string>;
  approved?: boolean;
} & Record<string, unknown>;

const makeItems = (): ItemFixture[] => [
  {
    id: 'rec-1',
    kind: 'recipe',
    hash: H.recipe,
    dependencies: { material: 'mat-1', presentation: 'pres-1' },
  },
  {
    id: 'pho-1',
    kind: 'photo',
    hash: H.photo,
    dependencies: { bouquet: 'bou-1' },
    approved: true,
  },
  {
    id: 'pres-1',
    kind: 'presentation',
    hash: H.presentation,
    dependencies: { material: 'mat-1' },
  },
  { id: 'mat-1', kind: 'material', hash: H.material, dependencies: {} },
  { id: 'bou-1', kind: 'bouquet', hash: H.bouquet, dependencies: {} },
];

const makeInput = () => ({
  target: { workshop: WS, version: VERSION },
  package: { workshop: WS, version: VERSION, items: makeItems() },
  inventory: [] as InventoryFixture[],
  receipts: [] as ReceiptFixture[],
});

const inventoryFor = (
  id: ItemId,
  overrides: Partial<InventoryFixture> = {},
): InventoryFixture => ({
  workshop: WS,
  version: VERSION,
  sourceId: id,
  targetId: DEST[id],
  digest: ITEM_HASH[id],
  ...overrides,
});

const receiptFor = (
  id: ItemId,
  overrides: Partial<ReceiptFixture> = {},
): ReceiptFixture => ({
  workshop: WS,
  version: VERSION,
  sourceId: id,
  targetId: DEST[id],
  digest: ITEM_HASH[id],
  ...overrides,
});

const getItem = (input: ReturnType<typeof makeInput>, id: string): ItemFixture => {
  const item = input.package.items.find((candidate) => candidate.id === id);
  if (item === undefined) {
    throw new Error('missing fixture item');
  }
  return item;
};

const deepFreeze = (value: unknown): void => {
  if (typeof value !== 'object' || value === null) {
    return;
  }
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  Object.freeze(value);
};

const blocked = (
  mutate: (input: ReturnType<typeof makeInput>) => void,
): (() => unknown) => {
  return () => {
    const input = makeInput();
    mutate(input);
    return input;
  };
};

describe('planWorkshopPreflight', () => {
  it('returns pending IDs in stable dependency order without changing input', () => {
    const input = makeInput();
    deepFreeze(input);
    const before = JSON.stringify(input);

    const plan = planWorkshopPreflight(input);

    expect(plan).toEqual({ pending: [...FULL_ORDER], verified: [] });
    expect(JSON.stringify(input)).toBe(before);

    const reordered = makeInput();
    reordered.package.items.reverse();
    expect(planWorkshopPreflight(reordered)).toEqual(plan);
  });

  it('is idempotent across interruption and a lost acknowledgement', () => {
    const input = makeInput();
    input.inventory.push(inventoryFor('mat-1'), inventoryFor('bou-1'));
    input.receipts.push(receiptFor('mat-1'));

    const partial = planWorkshopPreflight(input);
    expect(partial).toEqual({
      pending: ['pres-1', 'rec-1', 'pho-1'],
      verified: ['mat-1', 'bou-1'],
    });
    expect(planWorkshopPreflight(input)).toEqual(partial);

    input.inventory.push(
      inventoryFor('pho-1'),
      inventoryFor('pres-1'),
      inventoryFor('rec-1'),
    );
    input.receipts.push(receiptFor('pho-1'), receiptFor('pres-1'), receiptFor('rec-1'));

    const complete = planWorkshopPreflight(input);
    expect(complete).toEqual({ pending: [], verified: [...FULL_ORDER] });
    expect(planWorkshopPreflight(input)).toEqual(complete);
  });

  it('verifies matching source ID and hash without a receipt', () => {
    const input = makeInput();
    input.inventory.push(...FULL_ORDER.map((id) => inventoryFor(id)));

    expect(planWorkshopPreflight(input)).toEqual({
      pending: [],
      verified: [...FULL_ORDER],
    });
  });

  it('accepts a valid second scope with the same IDs', () => {
    const input = makeInput();
    input.target.workshop = OTHER_WS;
    input.package.workshop = OTHER_WS;
    input.target.version = 'v2';
    input.package.version = 'v2';
    input.inventory.push(
      inventoryFor('mat-1', { workshop: OTHER_WS, version: 'v2' }),
    );
    input.receipts.push(
      receiptFor('mat-1', { workshop: OTHER_WS, version: 'v2' }),
    );
    expect(planWorkshopPreflight(input)).toEqual({
      pending: ['pres-1', 'bou-1', 'rec-1', 'pho-1'],
      verified: ['mat-1'],
    });
  });

  it('accepts either typed recipe dependency', () => {
    const withMaterial = makeInput();
    getItem(withMaterial, 'rec-1').dependencies = { material: 'mat-1' };
    expect(planWorkshopPreflight(withMaterial)).toEqual({
      pending: [...FULL_ORDER],
      verified: [],
    });

    const withPresentation = makeInput();
    getItem(withPresentation, 'rec-1').dependencies = { presentation: 'pres-1' };
    expect(planWorkshopPreflight(withPresentation)).toEqual({
      pending: [...FULL_ORDER],
      verified: [],
    });
  });

  const blockedCases: Array<[string, () => unknown]> = [
    [
      'target workshop mismatch',
      blocked((input) => {
        input.target.workshop = OTHER_WS;
      }),
    ],
    [
      'package version mismatch',
      blocked((input) => {
        input.package.version = 'v2';
      }),
    ],
    [
      'invalid target workshop format',
      blocked((input) => {
        input.target.workshop = 'WS_A';
        input.package.workshop = 'WS_A';
      }),
    ],
    [
      'target workshop with leading hyphen',
      blocked((input) => {
        input.target.workshop = '-ws';
        input.package.workshop = '-ws';
      }),
    ],
    [
      'target workshop too long',
      blocked((input) => {
        const longWorkshop = 'a'.repeat(65);
        input.target.workshop = longWorkshop;
        input.package.workshop = longWorkshop;
      }),
    ],
    [
      'inventory workshop mismatch',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1', { workshop: OTHER_WS }));
      }),
    ],
    [
      'inventory version mismatch',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1', { version: 'v2' }));
      }),
    ],
    [
      'unexpected top-level field',
      blocked((input) => {
        Object.assign(input, { unexpected: true });
      }),
    ],
    [
      'unexpected item field',
      blocked((input) => {
        getItem(input, 'mat-1')['name'] = 'hidden';
      }),
    ],
    [
      'approval on non-photo item',
      blocked((input) => {
        getItem(input, 'mat-1').approved = true;
      }),
    ],
    [
      'photo without approval',
      blocked((input) => {
        delete getItem(input, 'pho-1').approved;
      }),
    ],
    [
      'photo explicitly unapproved',
      blocked((input) => {
        getItem(input, 'pho-1').approved = false;
      }),
    ],
    [
      'recipe without dependencies',
      blocked((input) => {
        getItem(input, 'rec-1').dependencies = {};
      }),
    ],
    [
      'recipe with unexpected dependency',
      blocked((input) => {
        getItem(input, 'rec-1').dependencies = { bouquet: 'bou-1' };
      }),
    ],
    [
      'recipe pairing material with presentation of a different material',
      blocked((input) => {
        input.package.items.push({
          id: 'mat-2',
          kind: 'material',
          hash: hash(7),
          dependencies: {},
        });
        getItem(input, 'rec-1').dependencies = {
          material: 'mat-2',
          presentation: 'pres-1',
        };
      }),
    ],
    [
      'presentation without material dependency',
      blocked((input) => {
        getItem(input, 'pres-1').dependencies = {};
      }),
    ],
    [
      'presentation with wrong dependency type',
      blocked((input) => {
        getItem(input, 'pres-1').dependencies = { material: 'bou-1' };
      }),
    ],
    [
      'presentation with missing dependency target',
      blocked((input) => {
        getItem(input, 'pres-1').dependencies = { material: 'mat-missing' };
      }),
    ],
    [
      'photo with wrong dependency field',
      blocked((input) => {
        getItem(input, 'pho-1').dependencies = { material: 'mat-1' };
      }),
    ],
    [
      'duplicate package source ID',
      blocked((input) => {
        input.package.items.push({ ...getItem(input, 'mat-1') });
      }),
    ],
    [
      'invalid source ID',
      blocked((input) => {
        getItem(input, 'mat-1').id = 'bad id';
      }),
    ],
    [
      'invalid content hash',
      blocked((input) => {
        getItem(input, 'mat-1').hash = 'A'.repeat(64);
      }),
    ],
    [
      'duplicate inventory source',
      blocked((input) => {
        input.inventory.push(
          inventoryFor('mat-1'),
          inventoryFor('mat-1', { targetId: 'dst-alt' }),
        );
      }),
    ],
    [
      'duplicate inventory target',
      blocked((input) => {
        input.inventory.push(
          inventoryFor('mat-1'),
          inventoryFor('pres-1', { targetId: DEST['mat-1'] }),
        );
      }),
    ],
    [
      'conflicting local inventory edit',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1', { digest: H.changed }));
      }),
    ],
    [
      'verified child with unverified dependency',
      blocked((input) => {
        input.inventory.push(inventoryFor('pres-1'));
      }),
    ],
    [
      'package content changed after acknowledgement',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1'));
        input.receipts.push(receiptFor('mat-1'));
        getItem(input, 'mat-1').hash = H.changed;
      }),
    ],
    [
      'missing inventory target after receipt',
      blocked((input) => {
        input.receipts.push(receiptFor('mat-1'));
      }),
    ],
    [
      'receipt target mismatch with inventory',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1', { targetId: 'dst-alt' }));
        input.receipts.push(receiptFor('mat-1'));
      }),
    ],
    [
      'receipt with different workshop',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1'));
        input.receipts.push(receiptFor('mat-1', { workshop: OTHER_WS }));
      }),
    ],
    [
      'receipt with different version',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1'));
        input.receipts.push(receiptFor('mat-1', { version: 'v2' }));
      }),
    ],
    [
      'receipt source mismatch with inventory',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1'));
        input.receipts.push(receiptFor('mat-1', { sourceId: 'bou-1' }));
      }),
    ],
    [
      'inventory source outside current package without receipt',
      blocked((input) => {
        input.inventory.push(inventoryFor('pho-1', { sourceId: 'old-photo' }));
      }),
    ],
    [
      'receipt source outside current package',
      blocked((input) => {
        input.receipts.push(receiptFor('mat-1', { sourceId: 'mat-unknown' }));
      }),
    ],
    [
      'changed content in acknowledged receipt',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1'));
        input.receipts.push(receiptFor('mat-1', { digest: H.changed }));
      }),
    ],
    [
      'duplicate receipt source',
      blocked((input) => {
        input.receipts.push(
          receiptFor('mat-1'),
          receiptFor('mat-1', { targetId: 'dst-alt' }),
        );
      }),
    ],
    [
      'duplicate receipt target',
      blocked((input) => {
        input.receipts.push(
          receiptFor('mat-1'),
          receiptFor('pres-1', { targetId: DEST['mat-1'] }),
        );
      }),
    ],
    [
      'duplicate target across inventory and receipt',
      blocked((input) => {
        input.inventory.push(inventoryFor('mat-1'));
        input.receipts.push(receiptFor('pres-1', { targetId: DEST['mat-1'] }));
      }),
    ],
    [
      'unexpected receipt field',
      blocked((input) => {
        input.receipts.push(Object.assign(receiptFor('mat-1'), { note: 'hidden' }));
      }),
    ],
    [
      'malformed inventory array',
      blocked((input) => {
        Object.assign(input, { inventory: null });
      }),
    ],
    [
      'malformed package items array',
      blocked((input) => {
        Object.assign(input.package, { items: null });
      }),
    ],
    [
      'null package item',
      blocked((input) => {
        input.package.items.push(null as unknown as ItemFixture);
      }),
    ],
    ['primitive input', () => 'x'],
    ['null input', () => null],
  ];

  describe('blocked input', () => {
    for (const [name, build] of blockedCases) {
      it(`blocks ${name}`, () => {
        expect(planWorkshopPreflight(build())).toBeNull();
      });
    }
  });
});
