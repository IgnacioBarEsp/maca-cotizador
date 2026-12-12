// Re-revisión 4 nube (rama nube/49-ramo-especial, que ya trae #48): «Por presupuesto» sí deja escribir el monto de la
// clienta, así que una cotización perdida al restaurar que lo tiene debe mostrarlo antes de «Borrar cotización …», y el
// comentario de RecoveredEntry.detail no debe decir que el presupuesto no se escribe. Va en product/app/src/sync/.
// Datos ficticios (D-031).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { META } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { readRecovered, recoveredSection } from './recovered';

const now = new Date('2026-12-11T18:00:00Z');

async function lostQuote(fields: Record<string, unknown>) {
  const store = new MemoryRecordStore();
  await store.applyPullPage([], { [META.recovered]: JSON.stringify([{ entity: 'quote', id: 'q-rr4', deleted: false, fields }]) });
  return recoveredSection(await readRecovered(store, now))!.rows[0]!;
}

describe('re-revisión 4 nube: lo perdido de «Por presupuesto» en la rama que lo deja escribir', () => {
  it('una cotización por presupuesto perdida muestra el monto de la clienta', async () => {
    const row = await lostQuote({ title: 'Ramo ficticio', entry: 'presupuesto', budgetCents: 30000, finalPriceCents: 26000 });
    expect(row.action).toMatch(/^Borrar/);
    expect(row.detail.join('\n')).toMatch(/Presupuesto.*\$300\.00/);
  });

  it('el comentario del detalle no dice que el presupuesto no se escribe', () => {
    const source = readFileSync(join(__dirname, 'recovered.ts'), 'utf8');
    const comment = source.slice(source.indexOf('export interface RecoveredEntry'), source.indexOf('detail?: string[];'));
    expect(comment).not.toMatch(/budget/);
  });
});

describe('re-revisión 4 nube (m-1): el monto va junto al precio y solo cuando hay uno', () => {
  it('se nombra «Presupuesto de la clienta», justo después del precio', async () => {
    const row = await lostQuote({ title: 'Ramo ficticio', entry: 'presupuesto', budgetCents: 30000, finalPriceCents: 26000 });
    const detail = row.detail;
    expect(detail).toContain('Presupuesto de la clienta $300.00');
    expect(detail.indexOf('Presupuesto de la clienta $300.00')).toBe(detail.indexOf('Precio $260.00') + 1);
  });

  it('sin monto, en cero o con un valor que no es entero, no agrega la línea', async () => {
    for (const budgetCents of [undefined, 0, 'mucho', 12.5]) {
      const row = await lostQuote({ title: 'Ramo ficticio', entry: 'modelo', budgetCents, finalPriceCents: 26000 });
      expect(row.detail.join('\n')).not.toMatch(/Presupuesto/);
    }
  });
});
