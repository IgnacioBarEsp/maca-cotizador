import { describe, expect, it } from 'vitest';
import { encodeDraft117, restoreDraft117 } from '../src/domain/quote-draft117';
import { editorPrice117, type Intent117 } from '../src/domain/editor-price117';
import { changePair117, type Pair117, type Part117 } from '../src/domain/quote-options117';
import type { Row117, Scope117 } from '../src/domain/recipe-edit117';

type Factor117 = Pair117['factors'][number];
type Line117 = Row117['line'];

type DraftLineJson = { qty: string; note?: string; [key: string]: unknown };
type DraftRowJson = { id: string; line: DraftLineJson; [key: string]: unknown };
type DraftPartJson = {
  id: string;
  model: string | null;
  size: string | null;
  rows: DraftRowJson[];
  intent: Record<string, unknown>;
  description: string;
  photoKey: string | null;
  priceCents: number;
  [key: string]: unknown;
};
type DraftJson = {
  version: number;
  workshop: string;
  proposal: string;
  active: string;
  budget: number | null;
  factors: unknown[];
  parts: DraftPartJson[];
  [key: string]: unknown;
};

const LIMIT = 16384;
const PHOTO_KEY = '0123456789abcdef0123456789abcdef';
const BASE_FACTORS: readonly Factor117[] = [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }];

function utf8Bytes(value: string): number {
  let bytes = 0;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else bytes += 3;
  }
  return bytes;
}

function mkScope(option: string, revision = 7): Scope117 {
  return { workshop: 'taller', session: 'sesion-vieja', proposal: 'prop-1', option, revision };
}

function owner(over: Partial<{ workshop: string; proposal: string; session: string }> = {}): {
  workshop: string;
  proposal: string;
  session: string;
} {
  return { workshop: 'taller', proposal: 'prop-1', session: 'sesion-nueva', ...over };
}

function line(qty = '3', note?: string): Line117 {
  const result: Line117 = {
    type: 'material',
    measure: 'unidad',
    qty,
    packagePriceCents: 200,
    unitsPerPackage: 1,
    applyFactor: true,
    materialId: 'mat-1',
    name: 'Rosa',
    kind: 'flor',
    recipeUnit: 'tallo',
    seasonApplied: false,
  };
  if (note !== undefined) result.note = note;
  return result;
}

function row(id: string, qty = '3', note?: string): Row117 {
  return { id, line: line(qty, note) };
}

type PartOpts = {
  status?: Part117['status'];
  model?: string | null;
  size?: string | null;
  photoKey?: string | null;
  description?: string;
  intent?: Intent117;
};

function part(id: string, rows: readonly Row117[], opts: PartOpts = {}): Part117 {
  return {
    id,
    model: opts.model ?? null,
    size: opts.size ?? null,
    recipe: { scope: mkScope(id, 7), rows },
    intent: opts.intent ?? { kind: 'auto' },
    status: opts.status ?? 'ready',
    description: opts.description ?? 'Ramo sintético',
    photoKey: opts.photoKey ?? null,
  };
}

function pair(
  parts: readonly Part117[],
  active: string,
  budget: number | null = null,
  factors: readonly Factor117[] = BASE_FACTORS,
): Pair117 {
  return { scope: mkScope(active, 7), parts, budget, factors };
}

function parseDraft(text: string): DraftJson {
  return JSON.parse(text) as DraftJson;
}

function mutateDraft(text: string, mutate: (draft: DraftJson) => void): string {
  const draft = parseDraft(text);
  mutate(draft);
  return JSON.stringify(draft);
}

describe('quote-draft117', () => {
  it('round-trips valid drafts in both directions without mutating originals', () => {
    const original = pair(
      [part('part-a', [row('row-1', '3', 'Nota ñ 🌿')], { photoKey: PHOTO_KEY, model: 'M1', size: 'M', description: 'Ramo ñandú' })],
      'part-a',
    );
    const before = JSON.stringify(original);
    const text = encodeDraft117(original, original.scope);
    expect(text).not.toBeNull();
    expect(JSON.stringify(original)).toBe(before);

    const encoded = text!;
    const restored = restoreDraft117(encoded, owner());
    expect(restored).not.toBeNull();
    const r = restored!;

    expect(r.scope).toEqual({ workshop: 'taller', session: 'sesion-nueva', proposal: 'prop-1', option: 'part-a', revision: 0 });
    expect(r.parts).toHaveLength(1);
    expect(r.parts[0]!.id).toBe('part-a');
    expect(r.parts[0]!.recipe.scope).toEqual({ workshop: 'taller', session: 'sesion-nueva', proposal: 'prop-1', option: 'part-a', revision: 0 });
    expect(r.parts[0]!.recipe.rows).toEqual(original.parts[0]!.recipe.rows);
    expect(r.parts[0]!.description).toBe('Ramo ñandú');
    expect(r.parts[0]!.photoKey).toBe(PHOTO_KEY);
    expect(r.budget).toBeNull();
    expect(r.factors).toEqual(BASE_FACTORS);

    const reencoded = encodeDraft117(r, r.scope);
    expect(reencoded).toBe(encoded);
  });
  it('rejects invalid inactive option lines on encode and restore', () => {
    const patches: Partial<Line117>[] = [
      { colorHex: 'not-a-color', colorId: 'c1', colorLabel: 'Rojo' },
      { colorId: 'c1' },
      { presentationSize: 'Grande' },
      { unitsPerPackage: 100001 },
      { name: 'x'.repeat(121) },
    ];
    const active = part('a', [row('r-a')]);
    const valid = pair([active, part('b', [row('r-b')])], 'a');
    const validText = encodeDraft117(valid, valid.scope);
    expect(validText).not.toBeNull();
    for (const patch of patches) {
      const p = pair([active, part('b', [{ id: 'x', line: { ...line(), ...patch } }])], 'a');
      expect(encodeDraft117(p, p.scope)).toBeNull();
      const text = mutateDraft(validText!, d => Object.assign(d.parts[1]!.rows[0]!.line, patch));
      expect(restoreDraft117(text, owner())).toBeNull();
    }
  });
  it('round-trips two option intents with budget and rejects invalid parts/factors', () => {
    const p = pair(
      [
        part('part-a', [row('row-a')], { intent: { kind: 'auto' } }),
        part('part-b', [{ id: 'x', line: { ...line('03.00'), colorId: 'r', colorHex: '#112233', colorLabel: 'Roja', presentationId: 'a', presentationSize: '10' } }], { intent: { kind: 'rule', id: 'base' } }),
      ],
      'part-a',
      1200,
    );
    const text = encodeDraft117(p, p.scope);
    expect(text).not.toBeNull();
    if (text === null) throw new Error('expected encoded draft');
    const restored = restoreDraft117(text, owner());
    expect(restored).not.toBeNull();
    if (restored === null) throw new Error('expected restored draft');
    expect(restored).toEqual({
      ...p,
      scope: { ...p.scope, session: owner().session, revision: 0 },
      parts: p.parts.map((part) => ({
        ...part,
        recipe: {
          ...part.recipe,
          scope: { ...part.recipe.scope, session: owner().session, revision: 0 },
        },
      })),
    });
    expect(encodeDraft117(restored, restored.scope)).toBe(text);
    expect(encodeDraft117({ ...p, parts: Object.assign([...p.parts], { extra: true }) }, p.scope)).toBeNull();
    expect(encodeDraft117({ ...p, factors: [...p.factors, { id: 'promo', label: 'Promo', multiplier: '2.12345', isPromo: true, isBase: false }] }, p.scope)).toBeNull();
    expect(encodeDraft117({ ...p, factors: [...p.factors, ...Array.from({ length: 10 }, (_, i): Factor117 => ({ id: `promo-${i}`, label: `Promo ${i}`, multiplier: '1.5', isPromo: true, isBase: false }))] }, p.scope)).toBeNull();
  });
  it('preserves active part, part order and nested prices', () => {
    const a = part('part-a', [row('row-a1'), row('row-a2', '1')], { description: 'Opción A' });
    const b = part('part-b', [row('row-b1', '2', 'nota 🌿')], { description: 'Opción B', photoKey: PHOTO_KEY });
    const p = pair([b, a], 'part-a');
    const text = encodeDraft117(p, p.scope);
    expect(text).not.toBeNull();

    const draft = parseDraft(text!);
    expect(draft.active).toBe('part-a');
    expect(draft.parts.map((item) => item.id)).toEqual(['part-b', 'part-a']);

    const priceA = editorPrice117(a.recipe.rows.map((item) => item.line), BASE_FACTORS, null, a.intent, a.status)!.priceCents;
    const priceB = editorPrice117(b.recipe.rows.map((item) => item.line), BASE_FACTORS, null, b.intent, b.status)!.priceCents;
    expect(draft.parts[0]!.priceCents).toBe(priceB);
    expect(draft.parts[1]!.priceCents).toBe(priceA);
    expect(draft.parts[1]!.rows.map((item) => item.id)).toEqual(['row-a1', 'row-a2']);

    const restored = restoreDraft117(text!, owner())!;
    expect(restored.scope.option).toBe('part-a');
    expect(restored.parts.map((item) => item.id)).toEqual(['part-b', 'part-a']);
    expect(restored.parts[0]!.recipe.scope.option).toBe('part-b');
    expect(restored.parts[1]!.recipe.scope.option).toBe('part-a');
  });

  it('computes exact pricing: 3 stems at 200 cents times 2.6 is 1560', () => {
    const p = pair([part('part-a', [row('row-1', '3')])], 'part-a');
    const priced = editorPrice117(p.parts[0]!.recipe.rows.map((item) => item.line), BASE_FACTORS, null, { kind: 'auto' }, 'ready');
    expect(priced?.priceCents).toBe(1560);

    const text = encodeDraft117(p, p.scope);
    expect(text).not.toBeNull();
    const draft = parseDraft(text!);
    expect(draft.parts[0]!.priceCents).toBe(1560);

    const restored = restoreDraft117(text!, owner())!;
    expect(restored.parts[0]!.recipe.rows[0]!.line.qty).toBe('3');
  });

  it('clears undo on immediate removal and after restore', () => {
    const p = pair([part('part-a', [row('row-a1')]), part('part-b', [row('row-b1')])], 'part-b');
    const removed = changePair117(p, p.scope, { kind: 'remove' });
    expect(removed).not.toBeNull();

    const text = encodeDraft117(removed!, removed!.scope);
    expect(text).not.toBeNull();
    expect(text!).not.toContain('undo');

    const restored = restoreDraft117(text!, owner())!;
    expect(Object.getOwnPropertySymbols(restored)).toHaveLength(0);
    expect(changePair117(restored, restored.scope, { kind: 'undo' })).toBeNull();
  });
  it('clears recipe undo after removing a row and restoring', () => {
    const p = pair([part('part-a', [row('row-a1'), row('row-a2')])], 'part-a');
    const removed = changePair117(p, p.scope, {
      kind: 'recipe',
      change: { kind: 'set', id: 'row-a1', qty: '0' },
    });
    expect(removed).not.toBeNull();
    expect(changePair117(removed!, removed!.scope, {
      kind: 'recipe',
      change: { kind: 'undo' },
    })).not.toBeNull();

    const text = encodeDraft117(removed!, removed!.scope);
    expect(text).not.toBeNull();
    const restored = restoreDraft117(text!, owner())!;
    const restoredText = encodeDraft117(restored, restored.scope);
    expect(restoredText).not.toBeNull();
    expect(restoredText!).toContain('row-a2');
    expect(restoredText!).not.toContain('row-a1');
    expect(changePair117(restored, restored.scope, {
      kind: 'recipe',
      change: { kind: 'undo' },
    })).toBeNull();
  });
  it('rejects foreign expected scopes, owners and mismatched recipe scopes', () => {
    const p = pair([part('part-a', [row('row-1')])], 'part-a');
    const text = encodeDraft117(p, p.scope)!;

    expect(encodeDraft117(p, { ...p.scope, revision: 8 })).toBeNull();
    expect(encodeDraft117(p, { ...p.scope, session: 'otra-sesion' })).toBeNull();
    expect(encodeDraft117(p, { ...p.scope, option: 'part-b' })).toBeNull();

    expect(restoreDraft117(text, owner({ workshop: 'otro-taller' }))).toBeNull();
    expect(restoreDraft117(text, owner({ proposal: 'otra-prop' }))).toBeNull();

    const firstPart = p.parts[0]!;
    const withRecipeScope = (scope: Partial<typeof firstPart.recipe.scope>): Pair117 => ({
      ...p,
      parts: [{ ...firstPart, recipe: { ...firstPart.recipe, scope: { ...firstPart.recipe.scope, ...scope } } }],
    });
    expect(encodeDraft117(withRecipeScope({ revision: -1 }), p.scope)).toBeNull();
    expect(encodeDraft117(withRecipeScope({ workshop: 'otro-taller' }), p.scope)).toBeNull();
    expect(encodeDraft117(withRecipeScope({ session: 'otra-sesion' }), p.scope)).toBeNull();
    expect(encodeDraft117(withRecipeScope({ proposal: 'otra-prop' }), p.scope)).toBeNull();
    expect(encodeDraft117(withRecipeScope({ option: 'part-b' }), p.scope)).toBeNull();
    expect(encodeDraft117(withRecipeScope({ revision: 6 }), p.scope)).not.toBeNull();

    const promoBase = { ...BASE_FACTORS[0]!, isPromo: true };
    const promoPair = pair([part('part-a', [row('row-1')])], 'part-a', null, [promoBase]);
    expect(encodeDraft117(promoPair, promoPair.scope)).toBeNull();
  });

  it('uses the owner session, resets revisions and serializes no session/admin/undo data', () => {
    const p = pair([part('part-a', [row('row-1', '3', 'Nota 🌸')], { photoKey: PHOTO_KEY, description: 'Ñandú 🌼' })], 'part-a');
    const text = encodeDraft117(p, p.scope)!;

    expect(text).not.toContain('sesion-vieja');
    expect(text).not.toContain('session');
    expect(text).not.toContain('revision');
    expect(text).not.toContain('undo');
    expect(text).not.toContain('admin');
    expect(text).not.toContain('contact');

    const restored = restoreDraft117(text, owner())!;
    expect(restored.scope.session).toBe('sesion-nueva');
    expect(restored.scope.revision).toBe(0);
    expect(restored.parts[0]!.recipe.scope.session).toBe('sesion-nueva');
    expect(restored.parts[0]!.recipe.scope.revision).toBe(0);
  });

  it('rejects malformed text, duplicate JSON keys, unsupported versions and missing fields', () => {
    const p = pair([part('part-a', [row('row-1')])], 'part-a');
    const text = encodeDraft117(p, p.scope)!;

    expect(restoreDraft117('', owner())).toBeNull();
    expect(restoreDraft117('{', owner())).toBeNull();
    expect(restoreDraft117('null', owner())).toBeNull();
    expect(restoreDraft117(text.replace('"version":1', '"version":1,"version":1'), owner())).toBeNull();

    const wrongVersion = mutateDraft(text, (draft) => {
      draft.version = 2;
    });
    expect(restoreDraft117(wrongVersion, owner())).toBeNull();

    const missingDescription = mutateDraft(text, (draft) => {
      Reflect.deleteProperty(draft.parts[0]!, 'description');
    });
    expect(restoreDraft117(missingDescription, owner())).toBeNull();
  });

  it('rejects unknown own enumerable keys everywhere', () => {
    const p = pair([part('part-a', [row('row-1')])], 'part-a');
    const text = encodeDraft117(p, p.scope)!;

    const variants = [
      mutateDraft(text, (draft) => {
        draft.session = 'x';
      }),
      mutateDraft(text, (draft) => {
        draft.admin = { role: 'x' };
      }),
      mutateDraft(text, (draft) => {
        draft.parts[0]!.extra = 1;
      }),
      mutateDraft(text, (draft) => {
        draft.parts[0]!.rows[0]!.row = 1;
      }),
      mutateDraft(text, (draft) => {
        draft.parts[0]!.rows[0]!.line.extra = 1;
      }),
      mutateDraft(text, (draft) => {
        draft.parts[0]!.intent.id = 'rule-x';
      }),
      mutateDraft(text, (draft) => {
        draft.factors = [{ ...(draft.factors[0] as Record<string, unknown>), extra: 1 }];
      }),
    ];

    for (const variant of variants) expect(restoreDraft117(variant, owner())).toBeNull();
  });

  it('rejects non-ready statuses and invalid part or row cardinality', () => {
    expect(encodeDraft117(pair([], 'part-a'), mkScope('part-a'))).toBeNull();
    expect(encodeDraft117(pair([part('part-a', [])], 'part-a'), mkScope('part-a'))).toBeNull();

    const three = pair(
      [part('part-a', [row('row-a')]), part('part-b', [row('row-b')]), part('part-c', [row('row-c')])],
      'part-a',
    );
    expect(encodeDraft117(three, three.scope)).toBeNull();

    const sixtyOneRows = Array.from({ length: 61 }, (_, i) => row(`row-${i + 1}`));
    const tooManyRows = pair([part('part-a', sixtyOneRows)], 'part-a');
    expect(encodeDraft117(tooManyRows, tooManyRows.scope)).toBeNull();

    const pending = pair([part('part-a', [row('row-1')], { status: 'pending' })], 'part-a');
    expect(encodeDraft117(pending, pending.scope)).toBeNull();
    const stale = pair([part('part-a', [row('row-1')], { status: 'stale' })], 'part-a');
    expect(encodeDraft117(stale, stale.scope)).toBeNull();
  });

  it('rejects duplicate ids, noncanonical ids and invalid factors', () => {
    const dupPart = pair([part('part-a', [row('row-1')]), part('part-a', [row('row-2')])], 'part-a');
    expect(encodeDraft117(dupPart, dupPart.scope)).toBeNull();

    const dupRow = pair([part('part-a', [row('row-1'), row('row-1', '1')])], 'part-a');
    expect(encodeDraft117(dupRow, dupRow.scope)).toBeNull();

    const blankPart = pair([part('  ', [row('row-1')])], '  ');
    expect(encodeDraft117(blankPart, blankPart.scope)).toBeNull();

    const untrimmedRow = pair([part('part-a', [row(' row-1 ')])], 'part-a');
    expect(encodeDraft117(untrimmedRow, untrimmedRow.scope)).toBeNull();

    const base = pair([part('part-a', [row('row-1')])], 'part-a');
    const dupFactor: Pair117 = { ...base, factors: [BASE_FACTORS[0]!, { ...BASE_FACTORS[0]!, label: 'Otra' }] };
    expect(encodeDraft117(dupFactor, dupFactor.scope)).toBeNull();

    const badFactor: Pair117 = { ...base, factors: [{ ...BASE_FACTORS[0]!, multiplier: '2.6x' }] };
    expect(encodeDraft117(badFactor, badFactor.scope)).toBeNull();
  });

  it('rejects corrupted inactive part prices and mismatched recomputed cents', () => {
    const p = pair([part('part-a', [row('row-a')]), part('part-b', [row('row-b', '2')])], 'part-a');
    const text = encodeDraft117(p, p.scope)!;

    const corruptedInactive = mutateDraft(text, (draft) => {
      draft.parts[1]!.priceCents += 1;
    });
    expect(restoreDraft117(corruptedInactive, owner())).toBeNull();

    const changedQty = mutateDraft(text, (draft) => {
      draft.parts[0]!.rows[0]!.line.qty = '4';
    });
    expect(restoreDraft117(changedQty, owner())).toBeNull();
  });

  it('accepts only null or 32 lowercase hex photoKey and rejects data URIs/object URLs', () => {
    const p = pair([part('part-a', [row('row-1')], { photoKey: PHOTO_KEY })], 'part-a');
    const text = encodeDraft117(p, p.scope);
    expect(text).not.toBeNull();
    expect(text!).not.toContain('data:');

    const dataUri: Pair117 = pair([part('part-a', [row('row-1')], { photoKey: 'data:image/png;base64,AAAA' })], 'part-a');
    expect(encodeDraft117(dataUri, dataUri.scope)).toBeNull();

    const badUri = mutateDraft(text!, (draft) => {
      draft.parts[0]!.photoKey = 'data:image/png;base64,AAAA';
    });
    expect(restoreDraft117(badUri, owner())).toBeNull();

    const upper = mutateDraft(text!, (draft) => {
      draft.parts[0]!.photoKey = PHOTO_KEY.toUpperCase();
    });
    expect(restoreDraft117(upper, owner())).toBeNull();

    const objectUrl = mutateDraft(text!, (draft) => {
      draft.parts[0]!.photoKey = 'blob:https://example.invalid/1';
    });
    expect(restoreDraft117(objectUrl, owner())).toBeNull();
  });

  it('encodes and restores a no-reason pricing option while suggesting a reason', () => {
    const rows = [row('row-1', '3')];
    const noReason = part('part-a', rows, { intent: { kind: 'fixed', cents: 100, source: 'typed' } });
    const priced = editorPrice117(rows.map((item) => item.line), BASE_FACTORS, null, noReason.intent, 'ready');
    expect(priced?.reasonSuggested).toBe(true);
    expect(priced?.canAccept).toBe(true);

    const accepted = pair([noReason], 'part-a');
    const encoded = encodeDraft117(accepted, accepted.scope);
    expect(encoded).not.toBeNull();
    expect(parseDraft(encoded!).parts[0]!.intent).toEqual(noReason.intent);
    expect(restoreDraft117(encoded!, owner())).not.toBeNull();
  });

  it('restores a private reason and enforces Unicode limits', () => {
    const rows = [row('row-1', '3')];
    const withReason = part('part-a', rows, {
      intent: { kind: 'fixed', cents: 100, source: 'typed', reason: 'Descuento autorizado' },
    });
    const accepted = pair([withReason], 'part-a');
    const acceptedText = encodeDraft117(accepted, accepted.scope);
    expect(acceptedText).not.toBeNull();
    expect(parseDraft(acceptedText!).parts[0]!.intent).toMatchObject({
      kind: 'fixed',
      cents: 100,
      reason: 'Descuento autorizado',
    });
    expect(restoreDraft117(acceptedText!, owner())).not.toBeNull();

    const unicode = part('part-a', [row('row-1', '3', 'Nota ñ 🌿')], {
      description: 'Descripción ñandú 🌼',
      intent: { kind: 'auto', reason: 'motivo válido' },
    });
    const unicodePair = pair([unicode], 'part-a');
    const unicodeText = encodeDraft117(unicodePair, unicodePair.scope);
    expect(unicodeText).not.toBeNull();
    const restoredUnicode = restoreDraft117(unicodeText!, owner())!;
    expect(restoredUnicode.parts[0]!.description).toBe('Descripción ñandú 🌼');
    expect(restoredUnicode.parts[0]!.recipe.rows[0]!.line.note).toBe('Nota ñ 🌿');
    expect(restoredUnicode.parts[0]!.intent).toEqual({ kind: 'auto', reason: 'motivo válido' });

    const longDescription = pair([part('part-a', [row('row-1')], { description: 'x'.repeat(501) })], 'part-a');
    expect(encodeDraft117(longDescription, longDescription.scope)).toBeNull();

    const longReason = pair([part('part-a', [row('row-1')], { intent: { kind: 'auto', reason: 'x'.repeat(501) } })], 'part-a');
    expect(encodeDraft117(longReason, longReason.scope)).toBeNull();
  });

  it('enforces the UTF-8 byte limit both ways even when JS string length stays below 16384', () => {
    const underRows = Array.from({ length: 60 }, (_, i) => row(`row-${i + 1}`, '3', '😀'.repeat(7)));
    const under = pair([part('part-a', underRows)], 'part-a');
    const underText = encodeDraft117(under, under.scope);
    expect(underText).not.toBeNull();

    const overRows = Array.from({ length: 60 }, (_, i) => row(`row-${i + 1}`, '3', '😀'.repeat(9)));
    const over = pair([part('part-a', overRows)], 'part-a');
    expect(encodeDraft117(over, over.scope)).toBeNull();

    const p = over.parts[0]!;
    const price = editorPrice117(p.recipe.rows.map((item) => item.line), BASE_FACTORS, null, p.intent, p.status)!.priceCents;
    const candidate = JSON.stringify({
      version: 1,
      workshop: over.scope.workshop,
      proposal: over.scope.proposal,
      active: 'part-a',
      budget: null,
      factors: BASE_FACTORS,
      parts: [
        {
          id: 'part-a',
          model: null,
          size: null,
          rows: p.recipe.rows.map((item) => ({ id: item.id, line: item.line })),
          intent: { kind: 'auto' },
          description: p.description,
          photoKey: null,
          priceCents: price,
        },
      ],
    });

    expect(candidate.length).toBeLessThan(LIMIT);
    expect(utf8Bytes(candidate)).toBeGreaterThan(LIMIT);
    expect(restoreDraft117(candidate, owner())).toBeNull();
  });
});
