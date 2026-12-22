import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { readCatalog, type MaterialRecord } from '../catalog/repository';
import { allByTag, byTestId, click, settle, webScreen } from '../test/webDom';
import { Materials117 } from './Materials117.web';
import { UsadoEn118 } from './UsadoEn118.web';

const screen = webScreen();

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

const material: MaterialRecord = {
  id: 'm-rosa',
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  packagePriceCents: 1000,
  unitsPerPackage: 1,
  seasonPriceCents: null,
  applyFactor: true,
  synonyms: [],
  notes: null,
  photoKey: null,
  active: true,
  createdBy: 'f',
  createdAt: '2026-12-01T00:00:00Z',
};

describe('Usado en · Ramos que lo usan (#657)', () => {
  it('lista solo ramos activos del catálogo real, sin costos, y devuelve el foco al cerrar', async () => {
    const models = readCatalog([
      modelRecord('r-base', 'Ramo base ficticio', { recipe: [line('m-rosa')] }),
      modelRecord('r-variante', 'Ramo variante ficticio', {
        recipe: [line('m-otro')],
        variants: [{ id: 'v1', label: 'Grande', multiplier: '1', recipe117: [line('m-rosa')] }],
      }),
      modelRecord('r-inactivo', 'Ramo inactivo ficticio', { active: false }),
    ]).models;
    const loadModels = vi.fn(async () => models);
    await screen.mount(() => createElement(UsadoEn118, {
      material: { id: 'm-rosa', name: 'Rosa ficticia' },
      loadModels,
      onClose: vi.fn(),
    }));
    await settle(6);
    const sheet = byTestId(screen.container, 'used-in-sheet')!;
    expect(sheet.open).toBe(true);
    expect(sheet.textContent).toContain('Ramos que lo usan');
    expect(sheet.textContent).toContain('Rosa ficticia');
    expect(sheet.textContent).toContain('Ramo base ficticio');
    expect(sheet.textContent).toContain('Ramo variante ficticio');
    expect(sheet.textContent).not.toContain('Ramo inactivo ficticio');
    expect(sheet.textContent).not.toMatch(/\$|costo|precio/i);
    expect(loadModels).toHaveBeenCalledTimes(1);
  });

  it('muestra vacío y permite reintentar sin escribir', async () => {
    const loadModels = vi.fn()
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValueOnce([]);
    const onClose = vi.fn();
    await screen.mount(() => createElement(UsadoEn118, {
      material: { id: 'm-rosa', name: 'Rosa ficticia' },
      loadModels,
      onClose,
    }));
    await settle(6);
    expect(byTestId(screen.container, 'used-in-error')).toBeTruthy();
    const retry = allByTag(screen.container, 'button').find((node) => node.textContent === 'Reintentar')!;
    await click(retry);
    expect(loadModels).toHaveBeenCalledTimes(2);
    expect(byTestId(screen.container, 'used-in-empty')?.textContent).toContain('Todavía no se usa en un ramo.');
  });

  it('abre desde la ficha visible del insumo, conserva foco al cerrar y no lee costos', async () => {
    const loadModels = vi.fn(async () => readCatalog([modelRecord('r-base', 'Ramo base ficticio', {})]).models);
    await screen.mount(() => createElement(Materials117, {
      items: [material],
      save: vi.fn(async () => undefined),
      back: vi.fn(),
      purchase: vi.fn(),
      today: '2026-12-20',
      sheet: null,
      loadModels,
    }));
    await settle(10);
    const row = Array.from(screen.container.querySelectorAll('[data-testid="stock-row"]'))
      .find((node: any) => node.getAttribute('data-material-id') === 'm-rosa')!;
    await click(row);
    await settle(10);
    const trigger = byTestId(screen.container, 'stock-used-in')!;
    expect(trigger?.textContent).toBe('Ramos que lo usan');
    trigger.focus();
    await click(trigger);
    await settle(8);
    const sheet = byTestId(screen.container, 'used-in-sheet')!;
    expect(sheet.open).toBe(true);
    expect(byTestId(screen.container, 'used-in-list')?.textContent).toContain('Ramo base ficticio');
    expect(sheet.textContent).not.toMatch(/\$|Costo actual por unidad/i);
    await click(byTestId(screen.container, 'used-in-close')!);
    await settle(8);
    expect(byTestId(screen.container, 'used-in-sheet')).toBeNull();
    expect(screen.document.activeElement).toBe(trigger);
  });
});
