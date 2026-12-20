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
