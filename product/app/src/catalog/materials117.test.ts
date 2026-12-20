import { describe, expect, it, vi } from 'vitest';
import { changePresentationBin117, saveMaterial117 } from './materials117';
import { materialInputOf, readCatalog, type CatalogDeps, type MaterialInput } from './repository';
import type { Fields } from '../../../shared/src/protocol/types';

const NOW = '2026-12-20T10:00:00.000Z';
const CHECKED = '2026-12-01T08:00:00.000Z';

const p1 = {
  id: 'pres-1',
  label: 'Caja',
  unitsPerPackage: 10,
  packagePriceCents: 15000,
  active: true,
};
const p2 = {
  id: 'pres-2',
  label: 'Manojo',
  unitsPerPackage: 5,
  packagePriceCents: 8000,
  active: true,
};

function materialRecord(presentations: unknown, patch: Fields = {}) {
  return {
    entity: 'material' as const,
    id: 'mat-1',
    revision: 3,
    lastOpId: 'op-prev',
    updatedBy: 'D1',
    seq: 3,
    deleted: false,
    fields: {
      createdBy: 'uid-1',
      createdAt: '2026-11-01T08:00:00.000Z',
      name: 'Rosa',
      kind: 'flor',
      recipeUnit: 'tallo',
      packagePriceCents: 1500,
      unitsPerPackage: 10,
      costChecked117: CHECKED,
      applyFactor: true,
      active: true,
      notes: null,
      photoKey: null,
      presentations: JSON.stringify(presentations),
      ...patch,
    },
  };
}

function fakeDeps(
  record: ReturnType<typeof materialRecord>,
  options: { applyUpdates?: boolean; beforeUpdate?: (record: ReturnType<typeof materialRecord>) => void } = {},
) {
  const updates: Array<{ entity: string; id: string; patch: Fields }> = [];
  let currentRecord = record;
  const store = {
    listRecords: async () => [currentRecord],
    getRecord: async (entity: string, id: string) =>
      entity === 'material' && id === currentRecord.id ? currentRecord : undefined,
  } as unknown as CatalogDeps['store'];
  const engine = {
    assertWritable: () => undefined,
    create: async () => ({ opId: 'op-create' }),
    update: async (entity: string, id: string, patch: Fields, checkCurrent?: (existing: typeof record) => void, _photos?: unknown, beforeCommit?: () => Promise<void> | void) => {
      options.beforeUpdate?.(currentRecord);
      checkCurrent?.(currentRecord);
      await beforeCommit?.();
      updates.push({ entity, id, patch });
      if (options.applyUpdates !== false) {
        currentRecord = {
          ...currentRecord,
          revision: currentRecord.revision + 1,
          fields: { ...currentRecord.fields, ...patch },
        };
      }
      return { opId: `op-${updates.length}` };
    },
  } as unknown as CatalogDeps['engine'];
  const deps = {
    store,
    engine,
    author: 'uid-1',
    now: () => NOW,
    newId: () => `new-${updates.length + 1}`,
  } as CatalogDeps;
  return {
    deps,
    updates,
    record: () => currentRecord,
  };
}

describe('changePresentationBin117', () => {
  it('retira con un parche limitado a presentations y conserva costo, stock, recetas y fecha de verificación', async () => {
    const original = materialRecord([p1, p2]);
    const { deps, updates, record } = fakeDeps(original);

    const result = await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
    });

    expect(result).toEqual({
      opId: 'op-1',
      state: 'binned',
      fingerprint: JSON.stringify(JSON.parse(String(record().fields.presentations))),
    });
    expect(updates).toHaveLength(1);
    expect(Object.keys(updates[0]!.patch)).toEqual(['presentations']);
    expect(record().fields.costChecked117).toBe(CHECKED);
    expect(record().fields.packagePriceCents).toBe(original.fields.packagePriceCents);
    expect(record().fields.unitsPerPackage).toBe(original.fields.unitsPerPackage);
    const saved = JSON.parse(String(record().fields.presentations));
    expect(saved.map((entry: { id: string }) => entry.id)).toEqual(['pres-1', 'pres-2']);
    expect(saved[0]).toMatchObject({
      id: 'pres-1',
      label: p1.label,
      unitsPerPackage: p1.unitsPerPackage,
      packagePriceCents: p1.packagePriceCents,
      active: false,
      binnedAt117: NOW,
      previousActive117: true,
    });
    expect(saved[1]).toEqual(p2);
  });

  it('es idempotente al repetir retiro y recuperación sin encolar otra operación', async () => {
    const { deps, updates } = fakeDeps(materialRecord([p1, p2]));

    const first = await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
    });
    const repeated = await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
    });
    expect(first.opId).toBe('op-1');
    expect(repeated).toEqual({ opId: null, state: 'binned', fingerprint: first.fingerprint });
    expect(updates).toHaveLength(1);

    const restored = await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'restore',
    });
    const restoredAgain = await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'restore',
    });
    expect(restored.opId).toBe('op-2');
    expect(restored.state).toBe('restored');
    expect(restoredAgain).toEqual({ opId: null, state: 'restored', fingerprint: restored.fingerprint });
    expect(updates).toHaveLength(2);
    expect(Object.keys(updates[1]!.patch)).toEqual(['presentations']);
  });

  it('rechaza revisión o fingerprint viejos sin escribir', async () => {
    const { deps, updates } = fakeDeps(materialRecord([p1, p2]));

    await expect(changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
      expectedRevision: 2,
    })).rejects.toThrow();
    await expect(changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
      expectedRevision: 3,
      expectedFingerprint: JSON.stringify([p1]),
    })).rejects.toThrow();
    expect(updates).toHaveLength(0);
  });

  it('rechaza revisión avanzada en el lock aunque solo cambie el nombre y no encola', async () => {
    const { deps, updates, record } = fakeDeps(materialRecord([p1, p2]), {
      beforeUpdate: (current) => {
        // Pull concurrente tras la lectura previa: misma lista, revisión R+1 y otro nombre.
        current.revision += 1;
        current.fields = { ...current.fields, name: 'Rosa renombrada' };
      },
    });

    await expect(changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
      expectedRevision: 3,
    })).rejects.toThrow('La lista de presentaciones cambió; vuelve a abrir la ficha antes de reintentar.');
    expect(updates).toHaveLength(0);
    expect(record().revision).toBe(4);
    expect(record().fields.name).toBe('Rosa renombrada');
    expect(JSON.parse(String(record().fields.presentations))).toEqual([p1, p2]);
  });

  it('protege alcance, identidad y permiso de escritura revocado', async () => {
    const { deps, updates } = fakeDeps(materialRecord([p1, p2]));

    await expect(changePresentationBin117(deps, () => false, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
    })).rejects.toThrow();
    await expect(changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-inexistente',
      action: 'retire',
    })).rejects.toThrow();
    await expect(changePresentationBin117(deps, () => true, {
      materialId: 'mat-otro',
      presentationId: 'pres-1',
      action: 'retire',
    })).rejects.toThrow();
    const assertWritable = vi.spyOn(deps.engine, 'assertWritable').mockImplementation(() => {
      throw new Error('revocada');
    });
    await expect(changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
    })).rejects.toThrow();
    assertWritable.mockRestore();
    expect(updates).toHaveLength(0);
  });

  it('recupera con previousActive117 falso sin activar la presentación', async () => {
    const inactive = { ...p1, active: false };
    const { deps, updates, record } = fakeDeps(materialRecord([inactive, p2]));
    await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'retire',
    });
    const restored = await changePresentationBin117(deps, () => true, {
      materialId: 'mat-1',
      presentationId: 'pres-1',
      action: 'restore',
    });

    expect(restored.state).toBe('restored');
    expect(restored.opId).toBe('op-2');
    expect(restored.fingerprint).toBe(JSON.stringify(JSON.parse(String(record().fields.presentations))));
    expect(updates).toHaveLength(2);
    const saved = JSON.parse(String(record().fields.presentations));
    expect(saved[0].id).toBe('pres-1');
    expect(saved[0].active).toBe(false);
    expect(saved[0].binnedAt117).toBeUndefined();
    expect(saved[0].previousActive117).toBeUndefined();
    expect(saved[0].packagePriceCents).toBe(p1.packagePriceCents);
  });
});

describe('saveMaterial117 con filas retiradas', () => {
  it('conserva intacta la fila ya retirada en una edición ordinaria', async () => {
    const retired = { ...p1, active: false, binnedAt117: NOW, previousActive117: true };
    const original = materialRecord([retired, p2]);
    const { deps, updates, record } = fakeDeps(original);
    const base = materialInputOf(readCatalog([original]).materials[0]!);
    const p3 = { id: 'pres-3', label: 'Docena', unitsPerPackage: 12, packagePriceCents: 17000, active: true };
    const input: MaterialInput = {
      ...base,
      name: 'Rosa editada',
      presentations: [{ ...p1, active: true }, p3],
    };

    await saveMaterial117(deps, () => true, 'mat-1', input, base);

    expect(updates).toHaveLength(1);
    const saved = JSON.parse(String(record().fields.presentations));
    expect(saved.find((entry: { id: string }) => entry.id === 'pres-1')).toEqual(retired);
    expect(saved.find((entry: { id: string }) => entry.id === 'pres-3')).toEqual(p3);
  });

  it('no permite que un alta directa escriba marcas de papelera', async () => {
    const { deps } = fakeDeps(materialRecord([p1]));
    const base = materialInputOf(readCatalog([materialRecord([p1])]).materials[0]!);
    const marked = {
      ...base,
      name: 'Nueva',
      presentations: [{ ...p1, active: false, binnedAt117: NOW, previousActive117: true }],
    };
    await expect(saveMaterial117(deps, () => true, null, marked)).rejects.toThrow();
  });
});
