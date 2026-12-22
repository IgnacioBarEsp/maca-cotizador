import { describe, expect, it } from 'vitest';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { readCatalog } from './repository';
import { ramosQueUsan118 } from './usadoEn118';

const line = (materialId: string, alternatives: string[] = []) => ({
  materialId, measure: 'unidad' as const, qty: '1', alternatives,
});

function modelRecord(id: string, name: string, fields: Record<string, unknown>): LocalRecord {
  return {
    id,
    entity: 'model',
    fields: {
      name,
      description: null,
      photoKey: null,
      recipe: JSON.stringify(fields.recipe ?? [line('m-rosa')]),
      variants: JSON.stringify(fields.variants ?? []),
      sizeName: null,
      active: fields.active ?? true,
      ...(fields.binnedAt117 !== undefined ? { binnedAt117: fields.binnedAt117 } : {}),
      createdBy: 'f',
      createdAt: '2026-12-01T00:00:00Z',
    },
    revision: 1,
    deleted: false,
    updatedAt: '2026-12-01T00:00:00Z',
  } as unknown as LocalRecord;
}

describe('usadoEn118 · Ramos que lo usan', () => {
  it('lee la base y las variantes activas del catálogo real con el ID exacto, sin costos', () => {
    const records = [
      modelRecord('r-base', 'Ramo base ficticio', { recipe: [line('m-rosa')] }),
      modelRecord('r-variante', 'Ramo variante ficticio', {
        recipe: [line('m-otro')],
        variants: [{ id: 'v1', label: 'Grande', multiplier: '1', recipe117: [line('m-rosa')] }],
      }),
      modelRecord('r-alternativa', 'Ramo alternativa ficticio', { recipe: [line('m-otro', ['m-rosa'])] }),
      modelRecord('r-otro', 'Ramo otro ficticio', { recipe: [line('m-otro')] }),
      modelRecord('r-inactivo', 'Ramo inactivo ficticio', { active: false }),
      modelRecord('r-papelera', 'Ramo papelera ficticio', { binnedAt117: '2026-12-02T00:00:00Z' }),
    ];
    const models = readCatalog(records).models;
    const result = ramosQueUsan118(models, 'm-rosa');
    expect(result.map((ramo) => ramo.id).sort()).toEqual(['r-base', 'r-variante']);
    expect(result.every((ramo) => Object.keys(ramo).sort().join(',') === 'id,name')).toBe(true);
    expect(result.map((ramo) => ramo.name).join(' ')).not.toMatch(/\$|costo|precio/i);
  });

  it('no confunde nombres, alternativas, otro insumo ni un ID vacío', () => {
    const models = readCatalog([
      modelRecord('r-rosa-nombre', 'Rosa nombre parecido', { recipe: [line('m-otro')] }),
      modelRecord('r-alternativa', 'Ramo alternativa', { recipe: [line('m-otro', ['m-rosa'])] }),
    ]).models;
    expect(ramosQueUsan118(models, 'm-rosa')).toEqual([]);
    expect(ramosQueUsan118(models, '')).toEqual([]);
    expect(ramosQueUsan118(models, '  ')).toEqual([]);
  });
});
