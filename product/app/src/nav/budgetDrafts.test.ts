// Al volver a tocar un ramo por presupuesto se reabre su borrador, pero nunca el de otra clienta (#416, F2). Datos ficticios.
import { describe, expect, it } from 'vitest';
import type { QuoteRecord } from '../quote/repository';
import { budgetDraft, budgetKey } from './budgetDrafts';

const quote = (over: Partial<QuoteRecord>) => ({ id: 'q1', status: 'borrador', clientId: null, ...over }) as QuoteRecord;
const key = budgetKey('luna', null, 90000);
const drafts = { [key]: 'q1' };

describe('borradores por presupuesto', () => {
  it('el borrador de una clienta no se reabre al cotizar para otra', () => {
    expect(budgetDraft([quote({ clientId: 'clienta-a' })], drafts, key, 'clienta-b')).toBeUndefined();
    expect(budgetDraft([quote({ clientId: 'clienta-a' })], drafts, key, 'clienta-a')?.id).toBe('q1');
  });

  it('en la misma cotización sí se reabre, y lo ya enviado no', () => {
    expect(budgetDraft([quote({})], drafts, key, null)?.id).toBe('q1');
    expect(budgetDraft([quote({ clientId: 'clienta-a' })], drafts, key, null)?.id).toBe('q1');
    expect(budgetDraft([quote({ status: 'enviada' })], drafts, key, null)).toBeUndefined();
    expect(budgetDraft([quote({})], drafts, budgetKey('luna', null, 80000), null)).toBeUndefined();
  });
});
