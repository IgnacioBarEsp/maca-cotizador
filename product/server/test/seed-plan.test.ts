import { describe, expect, it } from 'vitest';
import { planSeed } from '../src/seed-plan';

type Json = Record<string, unknown>;
type Plan = Awaited<ReturnType<typeof planSeed>>;
type Row = Plan['rows'][number];

const WORKSHOP = 'taller-sintetico';
const OTHER_WORKSHOP = 'taller-sintetico-dos';
const PNG_1X1 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function material(fields: Json = {}, extra: Json = {}): Json {
  const baseFields: Json = {
    name: 'Rosa ficticia',
    kind: 'flor',
    recipeUnit: 'tallo',
    unitsPerPackage: 10,
    packagePriceCents: 10000,
    applyFactor: true,
    active: true,
    synonyms: '[]',
    presentations: JSON.stringify([
      {
        id: 'p1',
        label: 'Caja',
        unitsPerPackage: 10,
        packagePriceCents: 20000,
        active: true,
      },
    ]),
  };

  return {
    source: 'rosa',
    entity: 'material',
    fields: { ...baseFields, ...fields },
    proofs: { base: 'proof1', p1: 'proof2' },
    ...extra,
  };
}

function model(recipe: Json[], extra: Json = {}): Json {
  return {
    source: 'ramo',
    entity: 'model',
    fields: { name: 'Ramo ficticio', active: true },
    recipe,
    ...extra,
  };
}

function manifest(
  rows: Json[],
  options: { version?: string; workshop?: string } = {},
): string {
  return JSON.stringify({
    workshop: options.workshop ?? WORKSHOP,
    version: options.version ?? 'v1',
    rows,
  });
}

function rowFor(plan: Plan, source: string): Row {
  const row = plan.rows.find((candidate) => candidate.source === source);
  if (!row) {
    throw new Error(`Missing planned row for ${source}`);
  }
  return row;
}

describe('planSeed', () => {
  it('rejects a plan when a material presentation includes an unexpected proofPath', async () => {
    const row = material({presentations:JSON.stringify([{id:'p1',label:'Caja',unitsPerPackage:10,packagePriceCents:20000,active:true,proofPath:'synthetic'}])});
    const result=await planSeed(manifest([row]));
    expect(result.rows).toHaveLength(0);
    expect(result.issues.length).toBeGreaterThan(0);
  });
  it('requires the recipe line color to match the chosen presentation', async () => {
    const rosa = material({
      presentations: JSON.stringify([
        {
          id: 'p1',
          label: 'Caja',
          unitsPerPackage: 10,
          packagePriceCents: 20000,
          active: true,
          colorId: 'c1',
        },
      ]),
      colors: JSON.stringify([
        { id: 'c1', label: 'Rojo', hex: '#ff0000', active: true },
        { id: 'c2', label: 'Azul', hex: '#0000ff', active: true },
      ]),
    });
    const line = {
      source: 'rosa',
      measure: 'paquete',
      qty: '1',
      presentationId: 'p1',
    };

    for (const recipeLine of [line, { ...line, colorId: 'c2' }]) {
      const rejected = await planSeed(manifest([rosa, model([recipeLine])]));
      expect(rejected.issues.some((issue) => issue.source === 'ramo')).toBe(true);
      expect(rejected.rows.some((row) => row.source === 'ramo')).toBe(false);
    }

    const accepted = await planSeed(
      manifest([rosa, model([{ ...line, colorId: 'c1' }])]),
    );
    expect(accepted.issues).toEqual([]);
    const target = rowFor(accepted, 'rosa');
    const planned = rowFor(accepted, 'ramo');
    expect(JSON.parse(String(planned.fields.recipe))).toEqual([
      {
        materialId: target.id,
        measure: 'paquete',
        qty: '1',
        presentationId: 'p1',
        colorId: 'c1',
        alternatives: [],
      },
    ]);
  });

  it('reports a reference when a model requests a purchase presentation that does not exist', async () => {
    const plan = await planSeed(
      manifest([
        material(),
        model([
          {
            source: 'rosa',
            measure: 'paquete',
            qty: '1',
            presentationId: 'p2',
          },
        ]),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'ramo',
      reason: 'reference',
    });
    expect(plan.rows.some((row) => row.source === 'ramo')).toBe(false);
  });

  it('marks a null base cost pending while accepting an explicit zero base cost with proof', async () => {
    const pendingPlan = await planSeed(
      manifest([material({ packagePriceCents: null })]),
    );

    expect(pendingPlan.issues).toContainEqual({
      source: 'rosa',
      reason: 'pending',
    });
    expect(pendingPlan.rows).toEqual([]);

    const zeroPlan = await planSeed(
      manifest([material({ packagePriceCents: 0 })]),
    );

    expect(zeroPlan.issues).toEqual([]);
    expect(rowFor(zeroPlan, 'rosa').fields.packagePriceCents).toBe(0);
  });

  it('records a missing base proof as pending even when the cost is zero', async () => {
    const plan = await planSeed(
      manifest([
        material(
          { packagePriceCents: 0 },
          { proofs: { p1: 'proof2' } },
        ),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'rosa',
      reason: 'pending',
    });
    expect(plan.rows).toEqual([]);
  });

  it('marks a null presentation package price pending', async () => {
    const plan = await planSeed(
      manifest([
        material({
          presentations: JSON.stringify([
            {
              id: 'p1',
              label: 'Caja',
              unitsPerPackage: 10,
              packagePriceCents: null,
              active: true,
            },
          ]),
        }),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'rosa',
      reason: 'pending',
    });
    expect(plan.rows).toEqual([]);
  });

  it('records an identical duplicate as repeat and plans the row once', async () => {
    const plan = await planSeed(manifest([material(), material()]));

    expect(plan.issues).toEqual([{ source: 'rosa', reason: 'repeat' }]);
    expect(plan.rows).toHaveLength(1);
    expect(plan.rows[0]?.source).toBe('rosa');
  });

  it('records different rows with the same source as conflict', async () => {
    const plan = await planSeed(
      manifest([
        material({ name: 'Rosa ficticia' }),
        material({ name: 'Rosa alternativa' }),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'rosa',
      reason: 'conflict',
    });
    expect(plan.rows).toEqual([]);
  });

  it('reports a reference issue when an alias matches multiple materials', async () => {
    const plan = await planSeed(
      manifest([
        material(
          { name: 'Rosa uno', synonyms: JSON.stringify(['rosa']) },
          { source: 'rosa-uno' },
        ),
        material(
          { name: 'Rosa dos', synonyms: JSON.stringify(['rosa']) },
          { source: 'rosa-dos' },
        ),
        model([{ alias: 'rosa', measure: 'unidad', qty: '1' }]),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'ramo',
      reason: 'reference',
    });
    expect(plan.rows.some((row) => row.source === 'ramo')).toBe(false);
    expect(plan.rows.map((row) => row.source)).toEqual(['rosa-uno', 'rosa-dos']);
  });

  it('reports a reference issue when a recipe source does not exist', async () => {
    const plan = await planSeed(
      manifest([
        material(),
        model([{ source: 'ausente', measure: 'unidad', qty: '1' }]),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'ramo',
      reason: 'reference',
    });
    expect(plan.rows.map((row) => row.source)).toEqual(['rosa']);
  });

  it('does not resolve a recipe source that points to a model instead of a material', async () => {
    const plan = await planSeed(
      manifest([
        material(),
        model(
          [{ source: 'rosa', measure: 'unidad', qty: '1' }],
          { source: 'ramo-base' },
        ),
        model([{ source: 'ramo-base', measure: 'paquete', qty: '1' }]),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'ramo',
      reason: 'reference',
    });
    expect(plan.rows.some((row) => row.source === 'ramo')).toBe(false);
    expect(plan.rows.map((row) => row.source)).toContain('ramo-base');
  });

  it('resolves a unique alias to the target material and serializes the amount', async () => {
    const plan = await planSeed(
      manifest([
        material(
          { name: 'Rosa ficticia', synonyms: JSON.stringify(['rosa']) },
          { source: 'rosa-uno' },
        ),
        model([{ alias: 'rosa', measure: 'unidad', qty: '2' }]),
      ]),
    );

    expect(plan.issues).toEqual([]);
    expect(plan.rows.map((row) => row.entity)).toEqual(['material', 'model']);

    const target = rowFor(plan, 'rosa-uno');
    const ramo = rowFor(plan, 'ramo');

    expect(JSON.parse(String(ramo.fields.recipe))).toEqual([
      {
        materialId: target.id,
        measure: 'unidad',
        qty: '2',
        alternatives: [],
      },
    ]);
  });

  it('keeps the row id stable across version and name changes while digest changes only when row content changes', async () => {
    const original = rowFor(
      await planSeed(manifest([material()], { version: 'v1' })),
      'rosa',
    );
    const nextVersion = rowFor(
      await planSeed(manifest([material()], { version: 'v2' })),
      'rosa',
    );
    const renamed = rowFor(
      await planSeed(
        manifest([material({ name: 'Rosa renombrada' })], { version: 'v1' }),
      ),
      'rosa',
    );

    expect(nextVersion.id).toBe(original.id);
    expect(nextVersion.digest).toBe(original.digest);
    expect(renamed.id).toBe(original.id);
    expect(renamed.digest).not.toBe(original.digest);

    for (const row of [original, nextVersion, renamed]) {
      expect(row.digest).toMatch(/^[0-9a-f]{64}$/);
      expect(row.fields.seedDigest).toBe(row.digest);
    }
  });

  it('scopes row ids to the workshop', async () => {
    const first = rowFor(
      await planSeed(manifest([material()], { workshop: WORKSHOP })),
      'rosa',
    );
    const second = rowFor(
      await planSeed(manifest([material()], { workshop: OTHER_WORKSHOP })),
      'rosa',
    );

    expect(second.id).not.toBe(first.id);
  });

  it('rejects an unapproved photo with a photo issue', async () => {
    const plan = await planSeed(
      manifest([
        material(
          {},
          {
            photo: {
              source: 'foto-1',
              approved: false,
              type: 'image/png',
              base64: PNG_1X1,
            },
          },
        ),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'rosa',
      reason: 'photo',
    });
    expect(plan.rows).toEqual([]);
  });

  it('rejects a malformed photo with a photo issue', async () => {
    const plan = await planSeed(
      manifest([
        material(
          {},
          {
            photo: {
              source: 'foto-1',
              approved: true,
              type: 'image/gif',
              base64: 'not-a-valid-image',
            },
          },
        ),
      ]),
    );

    expect(plan.issues).toContainEqual({
      source: 'rosa',
      reason: 'photo',
    });
    expect(plan.rows).toEqual([]);
  });

  it('does not accept a caller-supplied fields.seedDigest as the row digest', async () => {
    const injected = 'a'.repeat(64);
    let plan: Plan | undefined;
    let error: unknown;

    try {
      plan = await planSeed(manifest([material({ seedDigest: injected })]));
    } catch (caught) {
      error = caught;
    }

    if (error !== undefined) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).not.toContain(injected);
    } else {
      expect(plan?.rows).toEqual([]);
      expect(plan?.issues.some((issue) => issue.source === 'rosa')).toBe(true);
      expect(
        plan?.rows.some((row) => row.fields.seedDigest === injected),
      ).toBe(false);
    }
  });

  it('throws a safe Error for a malformed manifest top level without raw data', async () => {
    const input = JSON.stringify({
      workshop: WORKSHOP,
      version: 'v1',
      rows: {},
    });
    let resolved = false;
    let error: unknown;

    try {
      await planSeed(input);
      resolved = true;
    } catch (caught) {
      error = caught;
    }

    expect(resolved).toBe(false);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toContain(WORKSHOP);
  });
});
