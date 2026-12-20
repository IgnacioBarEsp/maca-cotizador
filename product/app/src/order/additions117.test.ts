import { describe, expect, it } from 'vitest';
import { checkChoices545, choices545 } from './additions117';
import type { Extra545 } from '../../../shared/src/domain/additions117';
import { encodeBooking117, readBooking117 } from '../../../shared/src/domain/booking-fields117';
import { fromModel117 } from '../../../shared/src/domain/bouquet-size117';
import type { Source541 } from './purchaseTypes117';
import { purchases117 } from './purchases117';

const DAY = '2026-12-01';

function makeContext() {
  const model = {
    id: 'ramo-presentacion',
    name: 'Ramo con presentación',
    recipe: [
      {
        materialId: 'rosa',
        measure: 'unidad',
        qty: '2',
        alternatives: [],
        presentationId: 'p-mazo',
      },
    ],
    variants: [],
    active: true,
  };
  const bouquet = fromModel117(model as never);
  const supply = {
    id: 'rosa',
    name: 'Rosa',
    kind: 'flor',
    synonyms: [],
    recipeUnit: 'tallo',
    packagePriceCents: 1000,
    unitsPerPackage: 10,
    seasonPriceCents: null,
    applyFactor: false,
    active: true,
    presentations: [
      {
        id: 'p-mazo',
        label: 'Mazo',
        unitsPerPackage: 5,
        recipeUnit: 'manojo',
        packagePriceCents: 500,
        active: true,
      },
    ],
  };
  return {
    data: {
      bouquets: [bouquet],
      supplies: new Map([['rosa', supply]]),
      factors: [{ id: 'base', label: 'Principal', multiplier: '1', isBase: true }],
      season: false,
    },
  } as unknown as Parameters<typeof choices545>[0];
}

function bookingWith(extras: readonly Extra545[]): string {
  const encoded = encodeBooking117({
    version: '1',
    option: 'test',
    answeredAt: '2026-11-30T12:00:00.000Z',
    job: '',
    buyer: 'Prueba',
    channel: 'WhatsApp',
    zone: '',
    shift: '',
    driver: '',
    surprise: false,
    paidAt: null,
    reason: '',
    extras: [...extras],
  });
  if (encoded === null) throw new Error('Expected valid booking');
  return encoded;
}

function orderWith(id: string, extras: readonly Extra545[]) {
  return {
    id,
    quoteId: `quote-${id}`,
    clientId: null,
    modelId: null,
    origin: 'mostrador',
    description: `Pedido ${id}`,
    folio: `F-${id}`,
    folioReview: false,
    itemsCents: 0,
    shippingCents: 0,
    totalCents: 0,
    state: 'confirmado',
    stateHistory: [],
    modality: 'recoleccion',
    deliveryDate: DAY,
    shiftId: null,
    deliveryTime: null,
    createdAt: '2026-11-30T12:00:00.000Z',
    createdBy: 'test',
    pending: false,
    practice: false,
    lines: [],
    fields: { booking117: bookingWith(extras) },
  };
}

describe('additions117 choices545', () => {
  it('congela la presentación real y rechaza altas sin ID o con presentación distinta', () => {
    const ctx = makeContext();
    const created = choices545(ctx);
    expect(created).toHaveLength(1);
    const current = created[0];
    if (!current) throw new Error('Expected a model choice');
    expect(current.lines).toEqual([
      expect.objectContaining({
        materialId: 'rosa',
        name: 'Rosa',
        recipeUnit: 'manojo',
        qty: '2',
        measure: 'unidad',
        unitsPerPackage: 5,
        presentationId: 'p-mazo',
        presentationLabel: 'Mazo',
      }),
    ]);
    expect(checkChoices545(ctx, created)).toBe(true);

    const withoutPresentation = {
      ...current,
      lines: current.lines.map(({ presentationId, presentationLabel, ...line }) => line),
    } as Extra545;
    expect(checkChoices545(ctx, [withoutPresentation])).toBe(false);
    expect(
      withoutPresentation.kind === 'model' ? withoutPresentation.lines[0] : null,
    ).not.toHaveProperty('presentationId');
    expect(
      withoutPresentation.kind === 'model' ? withoutPresentation.lines[0] : null,
    ).not.toHaveProperty('presentationLabel');

    const omittedId = {
      ...current,
      lines: current.lines.map(({ presentationId, ...line }) => line),
    } as Extra545;
    expect(checkChoices545(ctx, [omittedId])).toBe(false);

    const changedPresentation = {
      ...current,
      lines: current.lines.map((line) => ({
        ...line,
        presentationId: 'p-otro',
        presentationLabel: 'Otro',
      })),
    } as Extra545;
    expect(checkChoices545(ctx, [changedPresentation])).toBe(false);

    const wrongLabel = {
      ...current,
      lines: current.lines.map((line) => ({
        ...line,
        presentationLabel: 'Otro',
      })),
    } as Extra545;
    expect(checkChoices545(ctx, [wrongLabel])).toBe(false);

    const omittedLabel = {
      ...current,
      lines: current.lines.map(({ presentationLabel, ...line }) => line),
    } as Extra545;
    expect(checkChoices545(ctx, [omittedLabel])).toBe(true);
  });

  it('lee el snapshot legado sin ID desde un pedido separado sin relajar el alta', () => {
    const ctx = makeContext();
    const current = choices545(ctx)[0];
    if (!current) throw new Error('Expected a model choice');
    const legacy = {
      ...current,
      lines: current.lines.map(({ presentationId, presentationLabel, ...line }) => line),
    } as Extra545;
    const legacyOrder = orderWith('o-legado', [legacy]);
    const parsed = readBooking117(legacyOrder.fields.booking117);
    expect(parsed).not.toBeNull();
    const parsedExtra = parsed?.extras?.[0];
    expect(parsedExtra?.kind).toBe('model');
    if (parsedExtra?.kind !== 'model') throw new Error('Expected a model extra');
    expect(parsedExtra.lines[0]).not.toHaveProperty('presentationId');
    expect(parsedExtra.lines[0]).not.toHaveProperty('presentationLabel');
    expect(checkChoices545(ctx, parsed?.extras ?? [])).toBe(false);
  });

  it('compras cuenta el extra creado por presentación sin mover el snapshot legado', () => {
    const ctx = makeContext();
    const current = choices545(ctx)[0];
    if (!current) throw new Error('Expected a model choice');
    const legacy = {
      ...current,
      lines: current.lines.map(({ presentationId, presentationLabel, ...line }) => line),
    } as Extra545;

    const item = {
      id: 'rosa',
      name: 'Rosa',
      kind: 'flor',
      synonyms: [],
      recipeUnit: 'tallo',
      packagePriceCents: 1000,
      unitsPerPackage: 10,
      seasonPriceCents: null,
      applyFactor: false,
      active: true,
      presentations: [
        {
          id: 'p-mazo',
          label: 'Mazo',
          unitsPerPackage: 5,
          recipeUnit: 'manojo',
          packagePriceCents: 500,
          active: true,
        },
      ],
    };
    const source = {
      orders: [orderWith('o-nuevo', [current]), orderWith('o-legado', [legacy])],
      items: [item],
      stock: { v: 1, modes: [], counts: [], bought: [] },
      raw: null,
    } as unknown as Source541;

    const view = purchases117(source, { from: DAY, to: DAY });
    const byKey = new Map(view.rows.map((row) => [row.key, row]));
    expect(byKey.get('rosa|manojo|p-mazo')).toMatchObject({
      name: 'Rosa · Mazo',
      unit: 'manojo',
      pack: 5,
      required: 200,
      need: 200,
    });
    expect(byKey.get('rosa|manojo')).toMatchObject({
      name: 'Rosa',
      unit: 'manojo',
      pack: 5,
      required: 200,
      need: 200,
    });
    expect(byKey.get('rosa|tallo')?.required).toBe(0);
  });
});
