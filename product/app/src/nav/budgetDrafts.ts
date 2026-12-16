// «Por presupuesto»: qué borrador se reabre al tocar otra vez el mismo ramo con el mismo monto (#416, F2).
import type { QuoteRecord } from '../quote/repository';

export const budgetKey = (modelId: string | null, variantId: string | null, budgetCents: number | null) => `${modelId}|${variantId ?? ''}|${budgetCents}`;

export function draftById(quotes: readonly QuoteRecord[], id: string | undefined): QuoteRecord | undefined {
  const record = id ? quotes.find((item) => item.id === id) : undefined;
  return record?.status === 'borrador' ? record : undefined;
}

/** El borrador de otra clienta nunca se reabre: se guardaría para esta con la receta y el precio de aquella. */
export function budgetDraft(quotes: readonly QuoteRecord[], drafts: Record<string, string> | undefined, key: string, clientId: string | null): QuoteRecord | undefined {
  const record = draftById(quotes, drafts?.[key]);
  return record && (!clientId || !record.clientId || record.clientId === clientId) ? record : undefined;
}
