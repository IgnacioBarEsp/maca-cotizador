import { describe, it, expect } from 'vitest';
import { editRecipe117, type Recipe117, type Row117, type Scope117 } from '../src/domain/recipe-edit117';
import type { QuoteMaterialLine } from '../src/domain/quote';

type Opts = { measure?: 'unidad' | 'paquete'; materialId?: string; presentationId?: string; colorId?: string; price?: number; units?: number; factor?: boolean; season?: boolean; missing?: true };

function mk(id: string, qty: string, o: Opts = {}): Row117 {
  const line: QuoteMaterialLine = {
    type: 'material', measure: o.measure ?? 'unidad', qty,
    packagePriceCents: o.price ?? 1200, unitsPerPackage: o.units ?? 1,
    applyFactor: o.factor ?? false, materialId: o.materialId ?? 'mat-a',
    name: 'Harina', kind: 'ingredient', recipeUnit: 'g', seasonApplied: o.season ?? false,
    ...(o.presentationId === undefined ? {} : { presentationId: o.presentationId }),
    ...(o.colorId === undefined ? {} : { colorId: o.colorId }),
    ...(o.missing === undefined ? {} : { presentationMissing: o.missing }),
  };
  return { id, line };
}
function sc(rev = 2): Scope117 { return { workshop: 'taller', session: 'sesion', proposal: 'prop', option: 'opt', revision: rev }; }
function rec(rows: readonly Row117[], rev = 2): Recipe117 { return { scope: sc(rev), rows }; }
function ok(r: Recipe117 | null): Recipe117 { if (r === null) throw new Error('expected recipe'); return r; }
  it('returns null when undo cannot advance after max revision', () => {
    const base = rec([mk('a', '2')], Number.MAX_SAFE_INTEGER - 1);
    expect(editRecipe117(base, base.scope, { kind: 'set', id: 'a', qty: '0' })).toBeNull();
  });
describe('recipe-edit117', () => {
  it('rejects add when recipeUnit differs', () => {
    const existing = mk('a', '1', { season: true });
    const incoming = mk('b', '1', { season: true });
    const base = rec([existing]);
    incoming.line.recipeUnit = 'kg';
    expect(editRecipe117(base, base.scope, { kind: 'add', row: incoming })).toBeNull();
  });
  it('rejects add when otherPriceCents differs', () => {
    const existing = mk('a', '1', { season: true });
    const incoming = mk('b', '1', { season: true });
    const base = rec([existing]);
    existing.line.otherPriceCents = 800;
    incoming.line.otherPriceCents = 900;
    expect(editRecipe117(base, base.scope, { kind: 'add', row: incoming })).toBeNull();
  });
  it('rejects add when quantity is too large', () => {
    const existing = mk('a', '1', { season: true });
    const incoming = mk('b', '1', { season: true });
    const base = rec([existing]);
    incoming.line.qty = '10000';
    expect(editRecipe117(base, base.scope, { kind: 'add', row: incoming })).toBeNull();
  });
  it('undoes original rows and scope after caller mutation, with frozen output', () => {
    const a = mk('a', '2');
    const b = mk('b', '3', { materialId: 'mat-b' });
    const base = rec([a, b]);
    const scope = base.scope;
    const removed = ok(editRecipe117(base, scope, { kind: 'set', id: 'a', qty: '0' }));
    expect(removed.rows.map((x) => x.id)).toEqual(['b']);
    expect(Object.isFrozen(removed)).toBe(true);
    expect(Object.isFrozen(removed.scope)).toBe(true);
    expect(Object.isFrozen(removed.rows)).toBe(true);
    expect(Object.isFrozen(base)).toBe(false);
    expect(Object.isFrozen(scope)).toBe(false);
    expect(Object.isFrozen(base.rows)).toBe(false);
    a.line.qty = '9'; a.id = 'z';
    b.line.qty = '7'; b.id = 'y';
    scope.workshop = 'otro'; scope.revision = 9;
    const restored = ok(editRecipe117(removed, removed.scope, { kind: 'undo' }));
    expect(restored.rows).toEqual([mk('a', '2'), mk('b', '3', { materialId: 'mat-b' })]);
    expect(restored.scope).toEqual({ ...removed.scope, revision: 4 });
    expect(restored.scope.workshop).toBe('taller');
  });
  it('rejects overlong zero-padded qty digits and blank presentationId on add', () => {
    const r = rec([mk('a', '2')]);
    expect(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '0000000001' })).toBeNull();
    expect(editRecipe117(r, r.scope, { kind: 'add', row: mk('c', '1', { presentationId: '' }) })).toBeNull();
  });
  it('rejects cross-scope commands and stale revisions', () => {
    const r = rec([mk('a', '2')]);
    const bad: Scope117[] = [{ ...r.scope, workshop: 'x' }, { ...r.scope, session: 'x' }, { ...r.scope, proposal: 'x' }, { ...r.scope, option: 'x' }, { ...r.scope, revision: 3 }];
    for (const e of bad) expect(editRecipe117(r, e, { kind: 'step', id: 'a', by: 1 })).toBeNull();
  });

  it('copies state and advances revision on success', () => {
    const r = rec([mk('a', '2')]);
    const out = ok(editRecipe117(r, r.scope, { kind: 'step', id: 'a', by: 1 }));
    expect(out).not.toBe(r); expect(out.rows).not.toBe(r.rows);
    expect(out.scope).toEqual({ ...r.scope, revision: 3 }); expect(out.rows[0]?.line.qty).toBe('3');
    expect(r.rows[0]?.line.qty).toBe('2'); expect(r.scope.revision).toBe(2);
  });

  it('rounds set quantities half-up to hundredths with comma decimals', () => {
    const r = rec([mk('a', '1')]);
    const up = ok(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '1,005' }));
    const down = ok(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '1,004' }));
    expect(up.rows[0]?.line.qty).toBe('1.01'); expect(down.rows[0]?.line.qty).toBe('1');
  });

  it('preserves untouched rows, order, and line fields', () => {
    const keep = mk('b', '3', { measure: 'paquete', materialId: 'mat-b', presentationId: 'pres-b', colorId: 'c1', price: 2500, units: 12, factor: true, season: true });
    const r = rec([mk('a', '1'), keep, mk('c', '4', { materialId: 'mat-c' })]);
    const out = ok(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '2' }));
    expect(out.rows.map((x) => x.id)).toEqual(['a', 'b', 'c']); expect(out.rows[1]).toEqual(keep); expect(out.rows[0]?.line).toEqual(mk('a', '2').line);
  });

  it('removes rows when the result rounds to zero or steps below zero', () => {
    const r = rec([mk('a', '1'), mk('b', '2', { materialId: 'mat-b' })]);
    expect(ok(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '0,004' })).rows.map((x) => x.id)).toEqual(['b']);
    const p = rec([mk('p', '0.5', { measure: 'paquete', units: 20 })]);
    expect(ok(editRecipe117(p, p.scope, { kind: 'step', id: 'p', by: -1 })).rows).toHaveLength(0);
  });

  it('steps unidades by 1 and paquetes by 0.5', () => {
    const u = rec([mk('u', '2')]); const p = rec([mk('p', '1', { measure: 'paquete', units: 20 })]);
    expect(ok(editRecipe117(u, u.scope, { kind: 'step', id: 'u', by: 1 })).rows[0]?.line.qty).toBe('3');
    expect(ok(editRecipe117(u, u.scope, { kind: 'step', id: 'u', by: -1 })).rows[0]?.line.qty).toBe('1');
    expect(ok(editRecipe117(p, p.scope, { kind: 'step', id: 'p', by: 1 })).rows[0]?.line.qty).toBe('1.5');
    expect(ok(editRecipe117(p, p.scope, { kind: 'step', id: 'p', by: -1 })).rows[0]?.line.qty).toBe('0.5');
  });

  it('adds new rows as quantity 1 and increments matching rows retaining id', () => {
    const r = rec([mk('old', '2', { materialId: 'm', presentationId: 'p', colorId: 'c' })]);
    const fresh = mk('new', '3', { materialId: 'm2', presentationId: 'p2', colorId: 'c2' });
    const appended = ok(editRecipe117(r, r.scope, { kind: 'add', row: fresh }));
    expect(appended.rows).toHaveLength(2); expect(appended.rows[1]).toEqual({ id: 'new', line: { ...fresh.line, qty: '1' } });
    const inc = ok(editRecipe117(r, r.scope, { kind: 'add', row: mk('new', '1', { materialId: 'm', presentationId: 'p', colorId: 'c' }) }));
    expect(inc.rows).toHaveLength(1); expect(inc.rows[0]?.id).toBe('old'); expect(inc.rows[0]?.line.qty).toBe('3');
  });

  it('rejects add conflicts or multiple matches, but separates distinct variants', () => {
    const o = { materialId: 'm', presentationId: 'p1', colorId: 'c' };
    const r = rec([mk('a', '1', o)]);
    for (const row of [mk('b', '1', { ...o, price: 999 }), mk('b', '1', { ...o, units: 7 }), mk('b', '1', { ...o, factor: true }), mk('b', '1', { ...o, season: true })]) expect(editRecipe117(r, r.scope, { kind: 'add', row })).toBeNull();
    const dup = rec([mk('a', '1', o), mk('b', '2', o)]);
    expect(editRecipe117(dup, dup.scope, { kind: 'add', row: mk('n', '1', o) })).toBeNull();
    const diffPres = ok(editRecipe117(r, r.scope, { kind: 'add', row: mk('b', '1', { ...o, presentationId: 'p2' }) }));
    const diffMeasure = ok(editRecipe117(r, r.scope, { kind: 'add', row: mk('b', '1', { ...o, measure: 'paquete' }) }));
    expect(diffPres.rows).toHaveLength(2); expect(diffMeasure.rows).toHaveLength(2);
  });

  it('rejects rows with missing costs or presentation', () => {
    const r = rec([mk('a', '1')]);
    for (const row of [mk('b', '1', { price: 0 }), mk('b', '1', { units: 0 }), mk('b', '1', { missing: true }), mk('b', '1', { materialId: '  ' })]) expect(editRecipe117(r, r.scope, { kind: 'add', row })).toBeNull();
  });

  it('rejects quantities above 9999 before rounding', () => {
    const r = rec([mk('a', '9999')]);
    expect(editRecipe117(r, r.scope, { kind: 'step', id: 'a', by: 1 })).toBeNull();
    expect(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '9999,001' })).toBeNull();
    expect(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty: '10000' })).toBeNull();
    expect(editRecipe117(r, r.scope, { kind: 'add', row: mk('n', '1', { materialId: 'mat-a' }) })).toBeNull();
  });

  it('rejects negative, exponent, malformed, and over-precision set values', () => {
    const r = rec([mk('a', '1')]);
    for (const qty of ['-1', '1e2', '1.12345678', 'abc', '1,2,3', '']) expect(editRecipe117(r, r.scope, { kind: 'set', id: 'a', qty })).toBeNull();
  });

  it('undoes only immediately after removal on exact output and advances revision', () => {
    const base = rec([mk('a', '2'), mk('b', '3', { materialId: 'mat-b' })]);
    const removed = ok(editRecipe117(base, base.scope, { kind: 'set', id: 'a', qty: '0' }));
    expect(removed.rows.map((x) => x.id)).toEqual(['b']);
    const restored = ok(editRecipe117(removed, removed.scope, { kind: 'undo' }));
    expect(restored.rows).toEqual(base.rows); expect(restored.scope).toEqual({ ...removed.scope, revision: 4 });
    const clone: Recipe117 = { ...removed, scope: { ...removed.scope } };
    expect(editRecipe117(clone, clone.scope, { kind: 'undo' })).toBeNull();
    const other = ok(editRecipe117(removed, removed.scope, { kind: 'step', id: 'b', by: 1 }));
    expect(editRecipe117(other, other.scope, { kind: 'undo' })).toBeNull();
    expect(editRecipe117(removed, { ...removed.scope, revision: 2 }, { kind: 'undo' })).toBeNull();
    expect(editRecipe117(base, base.scope, { kind: 'undo' })).toBeNull();
  });
});
