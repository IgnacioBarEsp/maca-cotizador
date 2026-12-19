import type { Confirmation117, Selection117 } from '../../../shared/src/domain/confirmation117';
import type { Review117 } from './review117';

/** La foto que una opción lleva en la tarjeta: su origen y su clave, o `null` si el origen no tiene clave. */
export function selection117(part: Review117['parts'][number]): Selection117 | null {
  const key = part.source === 'attached' ? part.attached
    : part.source === 'catalog' ? part.catalog
      : part.source === 'chosen' ? part.chosen
        : null;
  if (part.source !== 'none' && key === null) return null;
  return { option: part.option, size: part.size, source: part.source, key };
}

/**
 * #597 · La confirmación de la tarjeta tal como la propone la revisión, sin dibujarla: la usa «Apartar pedido» del
 * borrador, que anota la cotización como enviada por otro medio. Una foto elegida en el momento («chosen») necesita
 * prepararse antes y no cabe aquí.
 */
export function choice117(data: Review117): Confirmation117 | null {
  const options: Selection117[] = [];
  for (const part of data.parts) {
    if (part.source === 'chosen') return null;
    const selection = selection117(part);
    if (selection === null) return null;
    options.push(selection);
  }
  return { version: data.version, percent: data.percent, terms: data.terms, how: data.how, folio: data.folio, options };
}
