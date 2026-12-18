import type { ReviewProps117 } from '../ui/reviewProps117';
import { totals, checkFinalPrice } from '../../../shared/src/domain/pricing';
import { difference117 } from './readEditor117';
import type { Answer117 } from '../../../shared/src/domain/answer117';
import { readSentFields117 } from '../../../shared/src/domain/sent-fields117';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';
import { optionLines117 } from './readEditor117';

export type AnswerView117 = {
  job: string; version: string; active: string; answer: Answer117 | null;
  parts: readonly {
    difference: string;
    id: string; name: string; size: string; description: string; priceCents: number; costCents: number; reason: string; attached: boolean; photoKey: string | null;
    lines: readonly { id: string; name: string; qty: string; detail: string }[];
  }[];
};

type Sent117 = NonNullable<ReturnType<typeof readSentFields117>>;
type Pair117 = Sent117['pair'];
type Part117 = Pair117['parts'][number];
type Confirmation117 = Sent117['confirmation'];

function partView117(part: Part117, index: number, pair: Pair117, confirmation: Confirmation117): AnswerView117['parts'][number] {
  const selection = confirmation.options[index];
  if (!selection || selection.option !== part.id) throw new Error('selection mismatch');
  const price = editorPrice117(part.recipe.rows.map((row) => row.line), pair.factors, pair.budget, part.intent, part.status);
  if (!price || price.priceCents === null) throw new Error('price missing');
  const regularFactors = pair.factors.filter((factor) => factor.isPromo !== true);
  const regularTotals = totals(part.recipe.rows.map((row) => row.line), regularFactors);
  const refs = regularTotals.references
    .filter((reference) => reference.isPromo !== true)
    .map((reference) => ({
      id: reference.factorId,
      label: reference.label,
      cents: reference.priceCents,
    }));
  const check = checkFinalPrice(regularTotals, price.priceCents, regularFactors);
  const difference = difference117(check, refs, price.priceCents, price, pair.budget);
  return { difference,
    id: part.id,
    name: pair.details?.names.find((entry) => entry.option === part.id)?.name || 'Ramo a medida',
    size: selection.size, description: part.description, priceCents: price.priceCents, costCents: price.costCents, reason: part.intent.reason ?? '', attached: selection.source === 'attached', photoKey: selection.key,
    lines: optionLines117(part.recipe.rows) ?? [],
  };
}

export function answerView117(props: ReviewProps117): AnswerView117 | null {
  try {
    if (!props.current()) return null;
    const sent = readSentFields117(props.base, { workshop: props.ctx.data.workshop, session: props.ctx.data.sessionKey, proposal: props.proposal });
    if (!sent) return null;
    const parts = sent.pair.parts.map((part, i) => partView117(part, i, sent.pair, sent.confirmation));
    return {
      job: sent.pair.details?.job ?? '', version: sent.confirmation.version, active: sent.pair.scope.option, answer: sent.answer, parts,
    };
  } catch {
    return null;
  }
}
