import { describe, expect, it } from 'vitest';
import {
  bouquetListRows117,
  bouquetMatchesSearch117,
  bouquetSizeRows117,
  materialListRows117,
  matchesCombinedSearch117,
  presentationQualifier117,
  type MaterialListingRecord117,
} from './catalog117';

function material(
  overrides: Partial<MaterialListingRecord117> = {},
): MaterialListingRecord117 {
  return {
    id: 'rosa',
    name: 'Rosa',
    active: true,
    recipeUnit: 'tallo',
    packagePriceCents: 5000,
    unitsPerPackage: 5,
    applyFactor: true,
    ...overrides,
  };
}

describe('listados de materiales (#614)', () => {
  const presentations = [
    {
      id: 'p25',
      label: 'Paquete',
      size: '25 tallos',
      unitsPerPackage: 25,
      packagePriceCents: 50_000,
      active: true,
    },
    {
      id: 'p50',
      label: 'Caja',
      size: '50 tallos',
      unitsPerPackage: 50,
      packagePriceCents: null,
      active: true,
    },
    {
      id: 'p-old',
      label: 'Viejo',
      size: '100 tallos',
      unitsPerPackage: 100,
      packagePriceCents: 100_000,
      active: false,
    },
  ];

  it('agrupadas conserva una sola fila por material', () => {
    const rows = materialListRows117(
      [material({ presentations })],
      'grouped',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.key).toBe('rosa');
    expect(rows[0]?.presentation).toBeNull();
    expect(rows[0]?.presentationId).toBeNull();
    expect(rows[0]?.unit).toBe('tallo');
  });

  it('por separado muestra una fila por presentación activa con su ID, unidad, costo y pendiente real', () => {
    const rows = materialListRows117(
      [material({ presentations })],
      'separate',
    );
    expect(rows.map((row) => row.presentationId)).toEqual(['p25', 'p50']);
    expect(rows.map((row) => row.key)).toEqual(['rosa:p25', 'rosa:p50']);
    expect(rows.some((row) => row.presentationId === 'p-old')).toBe(false);

    const priced = rows[0]!;
    expect(priced.qualifier).toBe('Paquete · 25 tallos');
    expect(priced.unit).toBe('tallo');
    expect(priced.unitsPerPackage).toBe(25);
    expect(priced.packageCostCents).toBe(50_000);
    expect(priced.unitCostCents).toBe(2000);
    expect(priced.pending).toBe(false);

    const pending = rows[1]!;
    expect(pending.qualifier).toBe('Caja · 50 tallos');
    expect(pending.unitsPerPackage).toBe(50);
    expect(pending.packageCostCents).toBeNull();
    expect(pending.unitCostCents).toBeNull();
    expect(pending.pending).toBe(true);
  });

  it('un precio 0 capturado no es pendiente: sólo null es pendiente real', () => {
    const rows = materialListRows117(
      [
        material({
          presentations: [
            {
              id: 'zero',
              label: 'Muestra',
              size: '1 tallo',
              unitsPerPackage: 1,
              packagePriceCents: 0,
              active: true,
            },
          ],
        }),
      ],
      'separate',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.pending).toBe(false);
    expect(rows[0]?.unitCostCents).toBe(0);
  });

  it('separado proyecta la temporada vigente de Actual base:true y vuelve al habitual al expirar', () => {
    const actual = material({
      id: 'rosa-raiz',
      name: 'Rosa raíz',
      packagePriceCents: 25_000,
      unitsPerPackage: 10,
      seasonPriceCents: 31_000,
      seasonUntil117: '2026-12-31',
      presentations: [
        {
          id: 'actual',
          label: 'Actual',
          size: '10 tallos',
          unitsPerPackage: 10,
          packagePriceCents: 25_000,
          base: true,
          active: true,
        },
      ],
    });

    const active = materialListRows117([actual], 'separate', '', {
      today: '2026-12-20',
      season: false,
    });
    expect(active).toHaveLength(1);
    expect(active[0]?.packageCostCents).toBe(31_000);
    expect(active[0]?.unitCostCents).toBe(3100);
    expect(active[0]?.seasonApplied).toBe(true);
    expect(active[0]?.pending).toBe(false);
    expect(active[0]?.unit).toBe('tallo');

    const expired = materialListRows117([actual], 'separate', '', {
      today: '2027-01-01',
      season: true,
    });
    expect(expired[0]?.packageCostCents).toBe(25_000);
    expect(expired[0]?.unitCostCents).toBe(2500);
    expect(expired[0]?.seasonApplied).toBe(false);
    expect(expired[0]?.pending).toBe(false);

    const grouped = materialListRows117([actual], 'grouped', '', {
      today: '2026-12-20',
      season: true,
    });
    expect(grouped[0]?.packageCostCents).toBe(25_000);
    expect(grouped[0]?.unitCostCents).toBe(2500);
    expect(grouped[0]?.seasonApplied).toBeUndefined();
  });

  it('separado proyecta la temporada propia de otra presentación con su unidad y régimen del cotizador', () => {
    const item = material({
      packagePriceCents: 25_000,
      unitsPerPackage: 10,
      seasonPriceCents: 31_000,
      seasonUntil117: '2026-12-31',
      presentations: [
        {
          id: 'actual',
          label: 'Actual',
          unitsPerPackage: 10,
          packagePriceCents: 25_000,
          base: true,
          active: true,
        },
        {
          id: 'manojo',
          label: 'Manojo',
          recipeUnit: 'manojo',
          unitsPerPackage: 5,
          packagePriceCents: 12_000,
          seasonPriceCents: 15_000,
          active: true,
        },
      ],
    });

    const withSeason = materialListRows117([item], 'separate', '', {
      today: '2026-12-20',
      season: true,
    });
    const seasonal = withSeason.find((row) => row.presentationId === 'manojo');
    expect(seasonal?.unit).toBe('manojo');
    expect(seasonal?.unitsPerPackage).toBe(5);
    expect(seasonal?.packageCostCents).toBe(15_000);
    expect(seasonal?.unitCostCents).toBe(3000);
    expect(seasonal?.seasonApplied).toBe(true);
    expect(seasonal?.pending).toBe(false);

    const withoutSeason = materialListRows117([item], 'separate', '', {
      today: '2026-12-20',
      season: false,
    });
    const regular = withoutSeason.find((row) => row.presentationId === 'manojo');
    expect(regular?.unit).toBe('manojo');
    expect(regular?.packageCostCents).toBe(12_000);
    expect(regular?.unitCostCents).toBe(2400);
    expect(regular?.seasonApplied).toBe(false);
  });

  it('separado conserva $0 válido frente a costo pendiente null al proyectar', () => {
    const item = material({
      presentations: [
        {
          id: 'zero',
          label: 'Muestra',
          unitsPerPackage: 1,
          packagePriceCents: 0,
          active: true,
        },
        {
          id: 'pending',
          label: 'Caja',
          unitsPerPackage: 50,
          packagePriceCents: null,
          active: true,
        },
      ],
    });

    const rows = materialListRows117([item], 'separate', '', {
      today: '2026-12-20',
      season: true,
    });
    const zero = rows.find((row) => row.presentationId === 'zero');
    expect(zero?.packageCostCents).toBe(0);
    expect(zero?.unitCostCents).toBe(0);
    expect(zero?.pending).toBe(false);
    expect(zero?.seasonApplied).toBe(false);

    const pending = rows.find((row) => row.presentationId === 'pending');
    expect(pending?.packageCostCents).toBeNull();
    expect(pending?.unitCostCents).toBeNull();
    expect(pending?.pending).toBe(true);
    expect(pending?.seasonApplied).toBe(false);
  });

  it('separado no cae al precio habitual si la temporada no se puede representar', () => {
    const item = material({
      packagePriceCents: 25_000,
      unitsPerPackage: 10,
      seasonPriceCents: Number.MAX_SAFE_INTEGER,
      seasonUntil117: '2026-12-31',
      presentations: [
        {
          id: 'actual',
          label: 'Actual',
          unitsPerPackage: 20,
          packagePriceCents: 50_000,
          base: true,
          active: true,
        },
      ],
    });

    const rows = materialListRows117([item], 'separate', '', {
      today: '2026-12-20',
      season: true,
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.packageCostCents).toBeNull();
    expect(rows[0]?.unitCostCents).toBeNull();
    expect(rows[0]?.pending).toBe(false);
    expect(rows[0]?.priceUnavailable).toBe(true);
  });

  it('legado sin presentaciones conserva exactamente una fila en ambas vistas', () => {
    const legacy = material({
      id: 'eucalipto',
      name: 'Eucalipto',
      packagePriceCents: 5000,
      unitsPerPackage: 5,
    });
    for (const view of ['grouped', 'separate'] as const) {
      const rows = materialListRows117([legacy], view);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.key).toBe('eucalipto');
      expect(rows[0]?.presentation).toBeNull();
      expect(rows[0]?.presentationId).toBeNull();
      expect(rows[0]?.qualifier).toBeNull();
      expect(rows[0]?.unit).toBe('tallo');
      expect(rows[0]?.unitCostCents).toBe(1000);
    }
  });

  it('material activo con sólo presentaciones inactivas usa el respaldo base en ambas vistas', () => {
    const archived = material({
      id: 'clavel',
      name: 'Clavel',
      recipeUnit: 'tallo',
      packagePriceCents: 8000,
      unitsPerPackage: 10,
      presentations: [
        {
          id: 'p-archivada',
          label: 'Caja vieja',
          size: '50 tallos',
          unitsPerPackage: 50,
          packagePriceCents: 40_000,
          active: false,
        },
      ],
    });

    for (const view of ['grouped', 'separate'] as const) {
      const rows = materialListRows117([archived], view);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.key).toBe('clavel');
      expect(rows[0]?.material.id).toBe('clavel');
      expect(rows[0]?.presentation).toBeNull();
      expect(rows[0]?.presentationId).toBeNull();
      expect(rows[0]?.qualifier).toBeNull();
      expect(rows[0]?.unit).toBe('tallo');
      expect(rows[0]?.unitsPerPackage).toBe(10);
      expect(rows[0]?.packageCostCents).toBe(8000);
      expect(rows[0]?.unitCostCents).toBe(800);
      expect(rows[0]?.pending).toBe(false);
      expect(rows[0]?.searchText).toBe('clavel');

      expect(materialListRows117([archived], view, 'Clavel')).toHaveLength(1);
      expect(materialListRows117([archived], view, 'Caja vieja')).toEqual([]);
      expect(materialListRows117([archived], view, '50 tallos')).toEqual([]);
    }
  });

  it('presentación con unidad propia la usa en la fila separada', () => {
    const rows = materialListRows117(
      [
        material({
          presentations: [
            {
              id: 'manojo',
              label: 'Manojo',
              size: 'Grande',
              recipeUnit: 'manojo',
              unitsPerPackage: 10,
              packagePriceCents: 12_000,
              active: true,
            },
          ],
        }),
      ],
      'separate',
    );
    expect(rows[0]?.unit).toBe('manojo');
    expect(rows[0]?.unitCostCents).toBe(1200);
  });

  it('ambas vistas buscan por nombre + presentación/tamaño combinado y devuelven el mismo conjunto lógico', () => {
    const item = material({ presentations });
    const grouped = materialListRows117([item], 'grouped', 'Rosa 50');
    const separate = materialListRows117([item], 'separate', 'Rosa 50');

    expect(grouped).toHaveLength(1);
    expect(separate.map((row) => row.presentationId)).toEqual(['p50']);
    expect(new Set(grouped.map((row) => row.material.id))).toEqual(
      new Set(separate.map((row) => row.material.id)),
    );
    expect(
      materialListRows117([item], 'separate', 'tallos 25 paquete rosa').map(
        (row) => row.presentationId,
      ),
    ).toEqual(['p25']);
  });

  it('caso negativo: nombre con tamaño que no existe no coincide en ninguna vista', () => {
    const item = material({ presentations });
    expect(materialListRows117([item], 'grouped', 'Rosa 100')).toEqual([]);
    expect(materialListRows117([item], 'separate', 'Rosa 100')).toEqual([]);
    expect(materialListRows117([item], 'grouped', 'Tulipán 25')).toEqual([]);
    expect(materialListRows117([item], 'separate', 'Tulipán 25')).toEqual([]);
    expect(matchesCombinedSearch117(['Rosa', 'Paquete', '25 tallos'], 'Rosa 50')).toBe(
      false,
    );
  });

  it('calificador no repite etiqueta y tamaño cuando son iguales', () => {
    expect(presentationQualifier117({ label: '50 tallos', size: '50 tallos' })).toBe(
      '50 tallos',
    );
    expect(presentationQualifier117({ label: 'Caja', size: '50 tallos' })).toBe(
      'Caja · 50 tallos',
    );
  });
});

describe('listados de ramos por tamaño (#614)', () => {
  const sizes = [
    { id: null, label: 'Normal' },
    { id: 'size-50', label: '50 tallos' },
  ];
  const model = { id: 'ramo-1', name: 'Rosa clásica', sizes };

  it('por separado genera una fila por tamaño con el ID correcto', () => {
    const rows = bouquetSizeRows117(model.id, model.name, model.sizes);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.sizeId)).toEqual([null, 'size-50']);
    expect(rows.map((row) => row.key)).toEqual(['ramo-1:base', 'ramo-1:size-50']);
    expect(rows[1]?.qualifier).toBe('50 tallos');
  });

  it('agrupadas devuelve una fila por ramo y por separado una por tamaño', () => {
    const grouped = bouquetListRows117([model], 'grouped');
    const separate = bouquetListRows117([model], 'separate');
    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.key).toBe('ramo-1');
    expect(grouped[0]?.sizeId).toBeNull();
    expect(separate).toHaveLength(2);
    expect(separate.map((row) => row.sizeId)).toEqual([null, 'size-50']);
    expect(new Set(grouped.map((row) => row.modelId))).toEqual(
      new Set(separate.map((row) => row.modelId)),
    );
  });

  it('ambas vistas buscan nombre + tamaño combinado y devuelven el mismo ramo lógico', () => {
    const grouped = bouquetListRows117([model], 'grouped', 'Rosa 50');
    const separate = bouquetListRows117([model], 'separate', 'Rosa 50');
    expect(grouped).toHaveLength(1);
    expect(separate).toHaveLength(1);
    expect(separate[0]?.sizeId).toBe('size-50');
    expect(new Set(grouped.map((row) => row.modelId))).toEqual(
      new Set(separate.map((row) => row.modelId)),
    );
    expect(bouquetMatchesSearch117(model.name, model.sizes, 'Rosa 50')).toBe(
      true,
    );
  });

  it('caso negativo: un tamaño inexistente no coincide en ninguna vista', () => {
    expect(bouquetListRows117([model], 'grouped', 'Rosa 100')).toEqual([]);
    expect(bouquetListRows117([model], 'separate', 'Rosa 100')).toEqual([]);
    expect(bouquetListRows117([model], 'grouped', 'Tulipán')).toEqual([]);
    expect(bouquetListRows117([model], 'separate', 'Tulipán')).toEqual([]);
    expect(bouquetMatchesSearch117(model.name, model.sizes, 'Rosa 100')).toBe(
      false,
    );
  });

  it('ignora ramos inactivos en ambas vistas', () => {
    const inactive = { id: 'ramo-2', name: 'Rosa vieja', active: false, sizes };
    expect(bouquetListRows117([model, inactive], 'grouped')).toHaveLength(1);
    expect(bouquetListRows117([model, inactive], 'separate')).toHaveLength(2);
  });
});
