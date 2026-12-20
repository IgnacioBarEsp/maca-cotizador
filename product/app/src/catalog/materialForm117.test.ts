import { describe, expect, it } from 'vitest';
import type { MaterialRecord } from './repository';
import {
  beginForm117,
  newPresentation117,
  packageUnit117,
  prepareForm117,
  presentationUnitCost117,
  price117,
} from './materialForm117';
import {
  InvalidPresentationError,
  purchaseFor,
  seasonPriceForUnits,
  selectablePresentations,
} from '../../../shared/src/domain/material-presentations';

const today = '2026-12-20', lastDay = '2026-12-21';
const form = () => Object.assign(beginForm117(null, today), {
  name: 'Dalia flor', kind: 'flor', family: 'Dalia', unit: 'caja', base: '3.33',
  packN: '3', packCost: '10', season: '4', until: lastDay, extra: false,
});
const patch = (p: Partial<ReturnType<typeof form>>, items: readonly MaterialRecord[] = []) =>
  prepareForm117({ ...form(), ...p }, null, items, today);
const errored = (r: ReturnType<typeof prepareForm117>) => 'error' in r && r.error.length > 0;
const ok = (r: ReturnType<typeof prepareForm117>) => {
  expect('error' in r).toBe(false);
  if ('error' in r) throw new Error(r.error);
  return r.input;
};
const bad = (p: Partial<ReturnType<typeof form>>, items: readonly MaterialRecord[] = []) =>
  expect(errored(patch(p, items))).toBe(true);
const legacyMaterial = (over: Partial<MaterialRecord> = {}): MaterialRecord => ({
  id: 'm1',
  name: 'Dalia flor',
  kind: 'flor',
  family: 'Dalia',
  synonyms: [],
  recipeUnit: 'caja',
  packagePriceCents: 1000,
  unitsPerPackage: 3,
  seasonPriceCents: null,
  applyFactor: true,
  active: true,
  notes: null,
  photoKey: null,
  createdBy: 'lab',
  createdAt: today,
  ...over,
});

describe('materialForm117', () => {
  it('prices and reopens', () => {
    expect(packageUnit117('3', '10')).toBe(333);
    const input = ok(prepareForm117(form(), null, [], today));
    expect(input.packagePriceCents).toBe(1000);
    expect(input.seasonPriceCents).toBe(1200);
    const m: MaterialRecord = {
      ...input, id: 'm1', createdBy: 'lab', createdAt: '2026-12-20',
      notes: null, photoKey: null,
    };
    expect(price117(m, lastDay)).toBe(400);
    expect(price117(m, '2026-12-22')).toBe(333);
    const reopened = beginForm117(m, today);
    expect(reopened.name).toBe('Dalia flor');
    expect(reopened.season).toBe('4.00');
    expect(reopened.until).toBe(lastDay);
    reopened.season = '';
    reopened.until = '';
    const cleared = ok(prepareForm117(reopened, m, [m], today));
    expect(cleared.seasonPriceCents).toBeNull();
    expect(cleared.seasonUntil117).toBeNull();
    bad({ name: ' dalia FLOR ' }, [m]);
  });

  it('rejects dates', () => {
    bad({ until: '2026-02-30' });
    bad({ until: '2026-12-19' });
  });

  it('rejects packs and base', () => {
    for (const n of ['0', '-3', '2.5']) bad({ packN: n });
    for (const b of ['abc', '0', '-1']) bad({ base: b });
    bad({ packCost: '' });
    bad({ packN: '', packCost: '10' });
    expect(packageUnit117('2.5', '10')).toBeNull();
  });

  it('creates presentations and calculates their unit cost', () => {
    expect(presentationUnitCost117('4', '10')).toBe(250);
    expect(presentationUnitCost117('4', '')).toBeNull();
    const draft = form();
    const row = newPresentation117('manojo', draft.presentations, {
      label: 'Manojo',
      packN: '4',
      packCost: '10',
    });
    draft.presentations = [row];
    const input = ok(prepareForm117(draft, null, [], today));
    expect(input.presentations).toEqual([
      {
        id: row.id,
        label: 'Manojo',
        unitsPerPackage: 4,
        packagePriceCents: 1000,
        recipeUnit: 'manojo',
        active: true,
      },
    ]);
  });

  it('keeps legacy base untouched when only the name changes and materializes Actual when presentations change', () => {
    const metadata = {
      icon: 'flor',
      color: '#c2185b',
      colors: [{ id: 'color-1', label: 'Rosa', hex: '#c2185b', active: true }],
    };
    const legacy = legacyMaterial({ ...metadata, seasonPriceCents: 1234, seasonUntil117: lastDay });
    const draft = beginForm117(legacy, today);
    expect(legacy.presentations).toBeUndefined();
    expect(draft.presentations).toHaveLength(1);
    expect(draft.presentations[0]).toMatchObject({
      label: 'Actual',
      unit: 'caja',
      packN: '3',
      packCost: '10.00',
      source: 'legacy',
    });

    const renamed = { ...draft, name: 'Dalia renombrada' };
    const input = ok(prepareForm117(renamed, legacy, [legacy], today));
    expect(input.packagePriceCents).toBe(1000);
    expect(input.unitsPerPackage).toBe(3);
    expect(input.seasonPriceCents).toBe(1234);
    expect(input.seasonUntil117).toBe(lastDay);
    expect(input.icon).toBe('flor');
    expect(input.color).toBe('#c2185b');
    expect(input.colors).toEqual(metadata.colors);
    expect(input.presentations).toBeUndefined();

    const added = newPresentation117('manojo', draft.presentations, {
      label: 'Manojo',
      packN: '2',
      packCost: '5',
    });
    const withPresentation = ok(prepareForm117({ ...renamed, presentations: [...draft.presentations, added] }, legacy, [legacy], today));
    expect(withPresentation.presentations).toHaveLength(2);
    const actual = withPresentation.presentations![0]!;
    expect(actual).toMatchObject({
      id: draft.presentations[0]!.id,
      label: 'Actual',
      unitsPerPackage: 3,
      packagePriceCents: 1000,
      seasonPriceCents: 1234,
      recipeUnit: 'caja',
      active: true,
      base: true,
    });

    const stored: MaterialRecord = {
      ...legacy,
      ...withPresentation,
      id: legacy.id,
      notes: null,
      photoKey: null,
      createdBy: legacy.createdBy,
      createdAt: legacy.createdAt,
    };
    const reopened = beginForm117(stored, today);
    expect(reopened.presentations).toHaveLength(2);
    expect(reopened.presentations[0]).toMatchObject({
      id: actual.id,
      label: 'Actual',
      source: 'saved',
    });
    const confirmedAgain = ok(prepareForm117(reopened, stored, [stored], today));
    expect(confirmedAgain.presentations).toHaveLength(2);
    expect(confirmedAgain.presentations![0]!.id).toBe(actual.id);
    expect(confirmedAgain.presentations![0]!.base).toBe(true);
  });

  it('materializing an expired legacy season keeps its exact effective cost and date', () => {
    const expiredUntil = '2026-12-19';
    const legacy = legacyMaterial({ seasonPriceCents: 1234, seasonUntil117: expiredUntil });
    const draft = beginForm117(legacy, today);
    const renamed = ok(prepareForm117({ ...draft, name: 'Dalia vieja' }, legacy, [legacy], today));
    expect(renamed.presentations).toBeUndefined();
    expect(renamed.seasonPriceCents).toBe(1234);
    expect(renamed.seasonUntil117).toBe(expiredUntil);

    const added = newPresentation117('manojo', draft.presentations, {
      label: 'Manojo',
      packN: '2',
      packCost: '5',
    });
    const materialized = ok(prepareForm117({ ...draft, presentations: [...draft.presentations, added] }, legacy, [legacy], today));
    const actual = materialized.presentations![0]!;
    expect(actual).toMatchObject({ packagePriceCents: 1000, seasonPriceCents: 1234, base: true });
    expect(materialized.seasonUntil117).toBe(expiredUntil);

    const stored: MaterialRecord = {
      ...legacy,
      ...materialized,
      id: legacy.id,
      notes: null,
      photoKey: null,
      createdBy: legacy.createdBy,
      createdAt: legacy.createdAt,
    };
    const active = { ...stored, seasonActive117: true };
    const expired = { ...stored, seasonActive117: false };
    expect(purchaseFor(active, actual.id, false)).toMatchObject({
      packagePriceCents: 1234, unitsPerPackage: 3, seasonApplied: true, otherPriceCents: 1000,
    });
    expect(purchaseFor(expired, actual.id, true)).toMatchObject({
      packagePriceCents: 1000, unitsPerPackage: 3, seasonApplied: false, otherPriceCents: 1234,
    });
    expect(purchaseFor(expired, undefined, true)).toMatchObject({
      packagePriceCents: 1000, unitsPerPackage: 3, seasonApplied: false, otherPriceCents: 1234,
    });
  });

  it('materializing an edited Actual keeps its season instead of dropping it', () => {
    const legacy = legacyMaterial({ seasonPriceCents: 1234, seasonUntil117: '2026-12-19' });
    const draft = beginForm117(legacy, today);
    draft.presentations[0] = { ...draft.presentations[0]!, label: 'Caja base' };
    const input = ok(prepareForm117(draft, legacy, [legacy], today));
    expect(input.presentations).toHaveLength(1);
    expect(input.presentations![0]).toMatchObject({
      label: 'Caja base',
      unitsPerPackage: 3,
      packagePriceCents: 1000,
      seasonPriceCents: 1234,
      recipeUnit: 'caja',
      base: true,
    });
  });

  it('preserves saved presentation ids, metadata and omitted saved rows', () => {
    const metadata = {
      icon: 'flor',
      color: '#c2185b',
      colors: [{ id: 'color-1', label: 'Rosa', hex: '#c2185b', active: true }],
    };
    const original = legacyMaterial({
      ...metadata,
      presentations: [
        {
          id: 'pres-caja',
          label: 'Caja',
          unitsPerPackage: 3,
          packagePriceCents: 1000,
          recipeUnit: 'caja',
          size: 'Grande',
          colorId: 'color-1',
          seasonPriceCents: 1200,
          active: true,
        },
      ],
    });
    const draft = beginForm117(original, today);
    expect(draft.presentations).toHaveLength(1);
    draft.presentations[0] = {
      ...draft.presentations[0]!,
      label: 'Caja editada',
      packCost: '12',
    };
    const added = newPresentation117('manojo', draft.presentations, {
      label: 'Manojo',
      packN: '2',
      packCost: '5',
    });
    const pending = newPresentation117('pieza', [...draft.presentations, added], {
      label: 'Pieza',
      packN: '1',
      packCost: '',
    });
    draft.presentations.push(added, pending);

    const input = ok(prepareForm117(draft, original, [original], today));
    expect(input.icon).toBe('flor');
    expect(input.color).toBe('#c2185b');
    expect(input.colors).toEqual(metadata.colors);
    expect(input.presentations).toHaveLength(3);
    expect(input.presentations!.find((entry) => entry.id === 'pres-caja')).toMatchObject({
      label: 'Caja editada',
      unitsPerPackage: 3,
      packagePriceCents: 1200,
      recipeUnit: 'caja',
      size: 'Grande',
      colorId: 'color-1',
      seasonPriceCents: 1200,
      active: true,
    });
    expect(input.presentations!.find((entry) => entry.id === added.id)).toMatchObject({
      label: 'Manojo',
      unitsPerPackage: 2,
      packagePriceCents: 500,
      recipeUnit: 'manojo',
      active: true,
    });
    expect(input.presentations!.find((entry) => entry.id === pending.id)).toMatchObject({
      label: 'Pieza',
      unitsPerPackage: 1,
      packagePriceCents: null,
      recipeUnit: 'pieza',
      active: true,
    });

    const withoutSaved = {
      ...draft,
      presentations: draft.presentations.filter((entry) => entry.id !== 'pres-caja'),
    };
    const kept = ok(prepareForm117(withoutSaved, original, [original], today));
    expect(kept.presentations).toHaveLength(3);
    expect(kept.presentations!.find((entry) => entry.id === 'pres-caja')).toMatchObject({
      label: 'Caja',
      packagePriceCents: 1000,
    });
  });

  it('allows repeated presentation labels with distinct ids and preserves their metadata', () => {
    const colors = [
      { id: 'color-1', label: 'Rosa', hex: '#c2185b', active: true },
      { id: 'color-2', label: 'Blanco', hex: '#ffffff', active: true },
    ];
    const original = legacyMaterial({
      name: 'Dalia con paquetes',
      colors,
      presentations: [
        {
          id: 'pres-rosa',
          label: 'Paquete',
          unitsPerPackage: 10,
          packagePriceCents: 1000,
          recipeUnit: 'caja',
          size: 'Grande',
          colorId: 'color-1',
          seasonPriceCents: 1200,
          active: true,
        },
        {
          id: 'pres-blanco',
          label: 'Paquete',
          unitsPerPackage: 20,
          packagePriceCents: 1800,
          recipeUnit: 'caja',
          size: 'Chico',
          colorId: 'color-2',
          seasonPriceCents: null,
          active: false,
        },
      ],
    });
    const draft = beginForm117(original, today);
    expect(draft.presentations).toHaveLength(2);
    const input = ok(prepareForm117({ ...draft, name: 'Dalia renombrada' }, original, [original], today));
    expect(input.name).toBe('Dalia renombrada');
    expect(input.presentations).toEqual(original.presentations);

    const badId = { ...draft, presentations: [{ ...draft.presentations[0]!, id: 'no valido' }] };
    expect(errored(prepareForm117(badId, original, [original], today))).toBe(true);
    const repeatedId = {
      ...draft,
      presentations: [
        draft.presentations[0]!,
        { ...draft.presentations[1]!, id: draft.presentations[0]!.id },
      ],
    };
    expect(errored(prepareForm117(repeatedId, original, [original], today))).toBe(true);
  });

  it('rechaza etiquetas nuevas o renombradas indistinguibles y conserva las heredadas', () => {
    const row = { unitsPerPackage: 3, packagePriceCents: 1000, recipeUnit: 'caja', active: true };
    const presentations = [
      { ...row, id: 'a', label: 'Caja A', size: 'Grande', colorId: 'color-1' },
      { ...row, id: 'b', label: 'Caja B', size: 'Grande', colorId: 'color-1' },
      { ...row, id: 'c', label: 'Caja C', size: 'Chico', colorId: 'color-2' },
      { ...row, id: 'd', label: 'Suelta' },
    ];
    const original = legacyMaterial({ name: 'Caja', presentations });
    const draft = beginForm117(original, today);
    const renamed = ok(prepareForm117({ ...draft, name: 'Caja nueva' }, original, [original], today));
    expect(renamed.presentations).toEqual(presentations);

    const renamedColliding = {
      ...draft,
      presentations: [{ ...draft.presentations[0]!, label: ' caja b ' }, ...draft.presentations.slice(1)],
    };
    expect(errored(prepareForm117(renamedColliding, original, [original], today))).toBe(true);

    const renamedDistinguishable = {
      ...draft,
      presentations: [{ ...draft.presentations[0]!, label: 'caja c' }, ...draft.presentations.slice(1)],
    };
    expect(ok(prepareForm117(renamedDistinguishable, original, [original], today)).presentations?.[0])
      .toMatchObject({ label: 'caja c', size: 'Grande', colorId: 'color-1' });

    const added = newPresentation117('caja', draft.presentations, {
      label: ' suelta ',
      packN: '3',
      packCost: '10',
    });
    expect(errored(prepareForm117(
      { ...draft, presentations: [...draft.presentations, added] },
      original,
      [original],
      today,
    ))).toBe(true);
    expect(errored(prepareForm117(
      { ...draft, presentations: [added] },
      original,
      [original],
      today,
    ))).toBe(true);

    const legacy = legacyMaterial();
    const legacyDraft = beginForm117(legacy, today);
    const actualClash = newPresentation117('manojo', legacyDraft.presentations, {
      label: ' actual ',
      packN: '2',
      packCost: '5',
    });
    expect(errored(prepareForm117(
      { ...legacyDraft, presentations: [...legacyDraft.presentations, actualClash] },
      legacy,
      [legacy],
      today,
    ))).toBe(true);
  });

  it('acepta la temporada alta alcanzable y delega el desborde real al cálculo de unidades', () => {
    const season = '9999999.99';
    const seasonUnitCents = 999999999;
    const highUnits = 100000;
    const exactHighSeasonCents = seasonUnitCents * highUnits;
    expect(Number.isSafeInteger(exactHighSeasonCents)).toBe(true);

    const original = legacyMaterial({
      packagePriceCents: 10000,
      unitsPerPackage: 1,
      seasonPriceCents: null,
      presentations: [{
        id: 'pres-base',
        label: 'Actual',
        unitsPerPackage: 1,
        packagePriceCents: 10000,
        recipeUnit: 'caja',
        active: true,
        base: true,
      }],
    });
    const draft = beginForm117(original, today);
    const baseRow = { ...draft.presentations[0]!, packCost: '100' };
    const base = { ...draft, base: '100', packN: '', packCost: '', season, until: lastDay };
    const safe = ok(prepareForm117(
      { ...base, presentations: [{ ...baseRow, packN: String(highUnits) }] },
      original,
      [original],
      today,
    ));
    expect(safe.presentations![0]!.seasonPriceCents).toBe(exactHighSeasonCents);

    const lowerUnits = 2;
    const lower = ok(prepareForm117(
      { ...base, presentations: [{ ...baseRow, packN: String(lowerUnits) }] },
      original,
      [original],
      today,
    ));
    expect(lower.presentations![0]!.seasonPriceCents).toBe(seasonUnitCents * lowerUnits);

    const legacy = legacyMaterial({ packagePriceCents: 10000, unitsPerPackage: 1, seasonPriceCents: null });
    const legacyDraft = beginForm117(legacy, today);
    const legacyInput = ok(prepareForm117(
      {
        ...legacyDraft,
        base: '100',
        season,
        until: lastDay,
        presentations: [{ ...legacyDraft.presentations[0]!, packN: String(highUnits), packCost: '100' }],
      },
      legacy,
      [legacy],
      today,
    ));
    expect(legacyInput.presentations![0]!.seasonPriceCents).toBe(exactHighSeasonCents);

    expect(() => seasonPriceForUnits(Number.MAX_SAFE_INTEGER, 1, 2)).toThrow(RangeError);
  });

  it('derives the base mirror from the first priced explicit presentation on creation', () => {
    const draft = form();
    draft.base = '';
    draft.packN = '';
    draft.packCost = '';
    draft.season = '';
    draft.until = '';
    const pending = newPresentation117('pieza', [], {
      label: 'Pieza',
      packN: '1',
      packCost: '',
    });
    const priced = newPresentation117('manojo', [pending], {
      label: 'Manojo',
      packN: '4',
      packCost: '10',
    });
    draft.presentations = [pending, priced];
    const input = ok(prepareForm117(draft, null, [], today));
    expect(input.recipeUnit).toBe('manojo');
    expect(input.unitsPerPackage).toBe(4);
    expect(input.packagePriceCents).toBe(1000);
    expect(input.presentations).toEqual([
      {
        id: pending.id,
        label: 'Pieza',
        unitsPerPackage: 1,
        packagePriceCents: null,
        recipeUnit: 'pieza',
        active: true,
      },
      {
        id: priced.id,
        label: 'Manojo',
        unitsPerPackage: 4,
        packagePriceCents: 1000,
        recipeUnit: 'manojo',
        active: true,
      },
    ]);
    expect(selectablePresentations(input).map((entry) => entry.id)).toEqual([priced.id]);
  });

  it('keeps pending presentations null and hides the mandatory base mirror when all are pending', () => {
    const draft = form();
    draft.base = '';
    draft.packN = '';
    draft.packCost = '';
    draft.season = '';
    draft.until = '';
    const pending = newPresentation117('caja', draft.presentations, {
      label: 'Paquete',
      packN: '3',
      packCost: '',
    });
    draft.presentations = [pending];
    const input = ok(prepareForm117(draft, null, [], today));
    expect(input.recipeUnit).toBe('caja');
    expect(input.unitsPerPackage).toBe(3);
    expect(input.packagePriceCents).toBe(0);
    expect(input.presentations).toEqual([
      {
        id: pending.id,
        label: 'Paquete',
        unitsPerPackage: 3,
        packagePriceCents: null,
        recipeUnit: 'caja',
        active: true,
      },
    ]);
    expect(selectablePresentations(input)).toEqual([]);

    const free = form();
    free.base = '';
    free.packN = '';
    free.packCost = '';
    free.season = '';
    free.until = '';
    const zero = newPresentation117('manojo', [], {
      label: 'Cortesía',
      packN: '2',
      packCost: '0',
    });
    free.presentations = [zero];
    const zeroInput = ok(prepareForm117(free, null, [], today));
    expect(zeroInput.packagePriceCents).toBe(0);
    expect(zeroInput.presentations![0]!.packagePriceCents).toBe(0);
  });

  it('rejects changing the unit of a used presentation and keeps its id for another one', () => {
    const original = legacyMaterial({
      presentations: [
        {
          id: 'pres-caja',
          label: 'Caja',
          unitsPerPackage: 3,
          packagePriceCents: 1000,
          recipeUnit: 'caja',
          active: true,
        },
      ],
    });
    const draft = beginForm117(original, today);
    draft.presentations[0] = { ...draft.presentations[0]!, unit: 'manojo' };
    expect(errored(prepareForm117(draft, original, [original], today))).toBe(true);

    const alternative = newPresentation117('manojo', draft.presentations, {
      label: 'Caja (manojo)',
      packN: '3',
      packCost: '10',
    });
    draft.presentations = [
      { ...draft.presentations[0]!, unit: 'caja' },
      alternative,
    ];
    const input = ok(prepareForm117(draft, original, [original], today));
    expect(input.presentations).toHaveLength(2);
    expect(input.presentations![0]).toMatchObject({ id: 'pres-caja', recipeUnit: 'caja' });
    expect(input.presentations![1]).toMatchObject({
      id: alternative.id,
      recipeUnit: 'manojo',
    });
  });

  it('guarda la temporada $31→$40 y la borra en ficha antes y después de crear Actual', () => {
    const legacy = legacyMaterial({
      packagePriceCents: 25000,
      unitsPerPackage: 10,
      seasonPriceCents: 31000,
      seasonUntil117: lastDay,
    });
    const draftLegacy = beginForm117(legacy, today);
    expect(draftLegacy.season).toBe('31.00');

    const raisedLegacy = ok(prepareForm117({ ...draftLegacy, season: '40' }, legacy, [legacy], today));
    expect(raisedLegacy.seasonPriceCents).toBe(40000);
    expect(raisedLegacy.seasonUntil117).toBe(lastDay);
    expect(raisedLegacy.presentations).toBeUndefined();

    const clearedLegacy = ok(prepareForm117(
      { ...draftLegacy, season: '', until: '' },
      legacy,
      [legacy],
      today,
    ));
    expect(clearedLegacy.seasonPriceCents).toBeNull();
    expect(clearedLegacy.seasonUntil117).toBeNull();
    expect(clearedLegacy.presentations).toBeUndefined();

    const added = newPresentation117('manojo', draftLegacy.presentations, {
      label: 'Manojo',
      packN: '2',
      packCost: '5',
    });
    const materialized = ok(prepareForm117(
      { ...draftLegacy, presentations: [...draftLegacy.presentations, added] },
      legacy,
      [legacy],
      today,
    ));
    const actual = materialized.presentations!.find((entry) => entry.base === true);
    if (actual === undefined) throw new Error('Falta la presentación sintética Actual.');
    expect(actual).toMatchObject({ seasonPriceCents: 31000, base: true });
    const stored: MaterialRecord = {
      ...legacy,
      ...materialized,
      id: legacy.id,
      notes: null,
      photoKey: null,
      createdBy: legacy.createdBy,
      createdAt: legacy.createdAt,
    };

    const reopened = beginForm117(stored, today);
    expect(reopened.season).toBe('31.00');
    const raised = ok(prepareForm117({ ...reopened, season: '40' }, stored, [stored], today));
    expect(raised.seasonPriceCents).toBe(40000);
    expect(raised.seasonUntil117).toBe(lastDay);
    expect(raised.presentations!.find((entry) => entry.id === actual.id)).toMatchObject({
      seasonPriceCents: 40000,
      base: true,
    });
    const storedRaised: MaterialRecord = { ...stored, ...raised };
    expect(purchaseFor(
      { ...storedRaised, seasonActive117: true },
      actual.id,
      false,
    )).toMatchObject({ packagePriceCents: 40000, seasonApplied: true, otherPriceCents: 25000 });

    const reopenedRaised = beginForm117(storedRaised, today);
    const cleared = ok(prepareForm117(
      { ...reopenedRaised, season: '', until: '' },
      storedRaised,
      [storedRaised],
      today,
    ));
    expect(cleared.seasonPriceCents).toBeNull();
    expect(cleared.seasonUntil117).toBeNull();
    const clearedActual = cleared.presentations!.find((entry) => entry.id === actual.id);
    expect(clearedActual).toBeDefined();
    expect(clearedActual).not.toHaveProperty('seasonPriceCents');
    const storedCleared: MaterialRecord = { ...storedRaised, ...cleared };
    expect(purchaseFor(
      { ...storedCleared, seasonActive117: true },
      actual.id,
      true,
    )).toMatchObject({
      packagePriceCents: 25000,
      seasonApplied: false,
      otherPriceCents: null,
    });
  });

  it('permite precio regular local distinto en Actual y escala la temporada con su tamaño', () => {
    const original = legacyMaterial({
      packagePriceCents: 25000,
      unitsPerPackage: 10,
      seasonPriceCents: 31000,
      seasonUntil117: lastDay,
      presentations: [{
        id: 'pres-actual',
        label: 'Actual',
        unitsPerPackage: 5,
        packagePriceCents: 12000,
        recipeUnit: 'caja',
        seasonPriceCents: 15500,
        active: true,
        base: true,
      }],
    });
    const draft = beginForm117(original, today);
    draft.presentations[0] = {
      ...draft.presentations[0]!,
      packN: '5',
      packCost: '120',
    };
    const sameSeason = ok(prepareForm117(draft, original, [original], today));
    expect(sameSeason.presentations![0]).toMatchObject({
      id: 'pres-actual',
      unitsPerPackage: 5,
      packagePriceCents: 12000,
      seasonPriceCents: 15500,
      base: true,
    });
    const raised = ok(prepareForm117({ ...draft, season: '40' }, original, [original], today));
    expect(raised.presentations![0]).toMatchObject({
      unitsPerPackage: 5,
      packagePriceCents: 12000,
      seasonPriceCents: 20000,
      base: true,
    });
  });

  it('deja pendiente la presentación base sin temporada y bloquea su selección', () => {
    const original = legacyMaterial({
      packagePriceCents: 25000,
      unitsPerPackage: 10,
      seasonPriceCents: 31000,
      seasonUntil117: lastDay,
      presentations: [{
        id: 'pres-actual',
        label: 'Actual',
        unitsPerPackage: 10,
        packagePriceCents: 25000,
        recipeUnit: 'caja',
        seasonPriceCents: 31000,
        active: true,
        base: true,
      }],
    });
    const draft = beginForm117(original, today);
    draft.presentations[0] = { ...draft.presentations[0]!, packCost: '' };
    const input = ok(prepareForm117(draft, original, [original], today));
    const pending = input.presentations!.find((entry) => entry.id === 'pres-actual');
    expect(pending).toMatchObject({ packagePriceCents: null, base: true });
    expect(pending).not.toHaveProperty('seasonPriceCents');
    expect(selectablePresentations(input)).toEqual([]);
    const stored: MaterialRecord = {
      ...original,
      ...input,
      id: original.id,
      notes: null,
      photoKey: null,
      createdBy: original.createdBy,
      createdAt: original.createdAt,
    };
    expect(() => purchaseFor(
      { ...stored, seasonActive117: true },
      'pres-actual',
      true,
    )).toThrow(InvalidPresentationError);
  });

  it('pins the inherited unit when the material unit changes and rejects invalid pending costs', () => {
    const original = legacyMaterial({
      presentations: [
        {
          id: 'pres-caja',
          label: 'Caja',
          unitsPerPackage: 3,
          packagePriceCents: 1000,
          active: true,
        },
      ],
    });
    const draft = beginForm117(original, today);
    draft.unit = 'manojo';
    const input = ok(prepareForm117(draft, original, [original], today));
    expect(input.presentations![0]).toMatchObject({
      id: 'pres-caja',
      recipeUnit: 'caja',
    });

    const invalid = form();
    invalid.presentations = [
      newPresentation117('manojo', invalid.presentations, {
        label: 'Malo',
        packN: '2',
        packCost: '-1',
      }),
    ];
    bad({ presentations: invalid.presentations });
    const emptyName = form();
    emptyName.presentations = [
      newPresentation117('manojo', emptyName.presentations, {
        label: '   ',
        packN: '2',
        packCost: '',
      }),
    ];
    bad({ presentations: emptyName.presentations });
  });
});
