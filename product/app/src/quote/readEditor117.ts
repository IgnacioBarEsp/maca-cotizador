import type { Editor117, Line117, Option117 } from '../ui/editor117';
import type { Catalog117, Binding117 } from './openEditor117';
import { part117, sameCatalog117 } from './openEditor117';
import type { Row117, Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Part117 } from '../../../shared/src/domain/quote-options117';
import { reviewPair117 } from '../../../shared/src/domain/quote-options117';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';
import { checkFinalPrice, lineCost, totals } from '../../../shared/src/domain/pricing';
import { parseMoney } from '../../../shared/src/domain/money';
import { mxn117 } from '../ui/budgetPanel117';
import type { Sent } from '../../../shared/src/domain/sent-quote';
import { discountBaseForEditor117, discountReviewPrice117 } from './discountV2_117';

export type Head117 = {
  job: string;
  clientName: string | null;
  channel: string;
  channels: readonly string[];
};

export type { Line117 };

type Ref117 = { id: string; label: string; cents: number };
type PriceResult117 = NonNullable<ReturnType<typeof editorPrice117>>;
type Check117 = ReturnType<typeof checkFinalPrice>;
type Meta117 = {
  name: string;
  sizeId: string | null;
  size: string;
  sizes: readonly { id: string | null; label: string }[];
  custom: boolean;
};
type Built117 = {
  options: readonly Option117[];
  reviewable: boolean;
  typedOk: boolean;
};

function sameScope117(a: Scope117, b: Scope117): boolean {
  return (
    a.workshop === b.workshop &&
    a.session === b.session &&
    a.proposal === b.proposal &&
    a.option === b.option &&
    a.revision === b.revision
  );
}

function partScope117(scope: Scope117, expected: Scope117, partId: string): boolean {
  return (
    scope.workshop === expected.workshop &&
    scope.session === expected.session &&
    scope.proposal === expected.proposal &&
    scope.option === partId &&
    Number.isSafeInteger(scope.revision) &&
    scope.revision >= 0
  );
}

function meta117(part: Part117, ctx: Catalog117): Meta117 | null {
  if (part.model === null) {
    if (part.size !== null) return null;
    return {
      name: '',
      sizeId: null,
      size: 'Único',
      sizes: [{ id: null, label: 'Único' }],
      custom: true,
    };
  }

  const matches = ctx.data.bouquets.filter((bouquet) => bouquet.id === part.model);
  if (matches.length !== 1) return null;

  const bouquet = matches[0];
  if (!bouquet || bouquet.active !== true) return null;

  const sizeMatches = bouquet.sizes.filter((size) => size.id === part.size);
  if (sizeMatches.length !== 1) return null;

  const found = sizeMatches[0];
  if (!found) return null;
  if (!part117(ctx, part.recipe.scope, { kind: 'bouquet', id: bouquet.id, sizeId: found.id })) return null;

  const sizes = bouquet.sizes
    .filter((size) => part117(ctx, part.recipe.scope, { kind: 'bouquet', id: bouquet.id, sizeId: size.id }))
    .map((size) => ({
      id: size.id,
      label: size.label,
    }));

  return {
    name: bouquet.name,
    sizeId: part.size,
    size: found.label,
    sizes,
    custom: false,
  };
}

function formatPesos117(cents: number): string {
  if (!Number.isFinite(cents)) return '';
  const rounded = Math.round(cents);
  const negative = rounded < 0 ? '-' : '';
  const absolute = Math.abs(rounded);
  const whole = Math.floor(absolute / 100);
  const fraction = absolute % 100;
  if (fraction === 0) return `${negative}${whole}`;
  const padded = fraction < 10 ? `0${fraction}` : `${fraction}`;
  return `${negative}${whole}.${padded.replace(/0+$/, '')}`;
}

type OptionLineSource117 = NonNullable<Row117['line']>;

function name117(line: OptionLineSource117): string {
  const values = [line.name, line.colorLabel?.trim()].filter(
    (value, index, all): value is string => !!value && all.indexOf(value) === index,
  );
  return values.join(' · ');
}

function baselineName117(line: OptionLineSource117): string {
  const values = [
    line.name,
    line.colorLabel?.trim(),
    line.presentationLabel?.trim(),
    line.presentationSize?.trim(),
  ].filter(
    (value, index, all): value is string => !!value && all.indexOf(value) === index,
  );
  return values.join(' · ');
}

type Recipe117 = { recipeName: string; recipeDetail: string };

function recipeFields117(
  line: OptionLineSource117,
  name: string,
  unitText: string,
  totalText: string,
): Recipe117 | null {
  const label = typeof line.presentationLabel === 'string' ? line.presentationLabel.trim() : '';
  const size = typeof line.presentationSize === 'string' ? line.presentationSize.trim() : '';
  if (!label && !size) return null;

  const unitLabel = line.measure === 'paquete' ? 'paquete' : line.recipeUnit;
  const used = new Set<string>([
    ...name.split(' · ').map((part) => part.trim()),
    unitLabel.trim(),
  ]);
  const parts: string[] = [];
  for (const value of [label, size]) {
    if (!value || used.has(value)) continue;
    used.add(value);
    parts.push(value);
  }

  return {
    recipeName: name,
    recipeDetail: [unitText, ...parts, totalText].join(' · '),
  };
}

export function optionLines117(rows: readonly Row117[]): readonly Line117[] | null {
  const result: Line117[] = [];
  for (const row of rows) {
    const line = row.line;
    if (!line || !Number.isFinite(line.packagePriceCents)) return null;

    const unitLabel = line.measure === 'paquete' ? 'paquete' : line.recipeUnit;
    let unitCents: number;

    unitCents = Number(lineCost({ ...line, qty: '1' }).roundHalfUp());

    const totalCents = Number(lineCost(line).roundHalfUp());
    const unitText = `${mxn117(unitCents)} / ${unitLabel}`;
    const totalText = mxn117(totalCents);
    const detail = `${unitText} · ${totalText}`;
    const name = baselineName117(line);
    const recipe = recipeFields117(line, name117(line), unitText, totalText);
    result.push(recipe === null
      ? { id: row.id, name, qty: line.qty, detail }
      : { id: row.id, name, qty: line.qty, detail, ...recipe });
  }
  return result;
}

export function difference117(
  check: Check117 | null,
  refs: readonly Ref117[],
  final: number | null,
  priceResult: PriceResult117 | null,
  budget: number | null,
): string {
  const paragraphs: string[] = [];

  if (final !== null) {
    const shown = check ? check.effectiveFactorShown : null;
    let text = shown !== null && shown !== '' ? `Precio efectivo ×${shown}` : 'Precio efectivo Sin recargo';
    const first = refs[0];

    if (first) {
      if (final === first.cents) {
        text += ` · Igual a «${first.label}»`;
      } else {
        const diff = final - first.cents;
        const sign = diff > 0 ? '+' : '−';
        text += ` · ${sign}${mxn117(Math.abs(diff))} frente a «${first.label}»`;
      }
    }

    if ((priceResult !== null && final < priceResult.costCents) || check?.belowPlainCost === true) {
      text += ' Este precio queda por debajo del costo.';
    }
    paragraphs.push(text);
  }

  if (budget !== null && Number.isFinite(budget)) {
    const budgetText = `Presupuesto de ${mxn117(budget)}.`;
    if (priceResult && priceResult.minimumCents > budget) {
      paragraphs.push(
        `${budgetText} La referencia más baja supera el presupuesto por ${mxn117(priceResult.minimumCents - budget)}. Ajusta cantidades.`,
      );
    } else if (final === null || !Number.isFinite(final)) {
      paragraphs.push(budgetText);
    } else if (final <= budget) {
      paragraphs.push(`${budgetText} Quedan ${mxn117(budget - final)}.`);
    } else {
      paragraphs.push(`${budgetText} Te pasas por ${mxn117(final - budget)}.`);
    }
  }


  return paragraphs.join('\n\n');
}

function build117(state: Binding117, ctx: Catalog117, expected: Scope117): Built117 | null {
  if (!state || !ctx || !ctx.data || !expected) return null;
  if (!sameCatalog117(state, ctx, expected)) return null;
  if (state.catalogKey !== ctx.key) return null;
  if (!state.pair || !sameScope117(state.pair.scope, expected)) return null;
  if (ctx.data.workshop !== expected.workshop) return null;
  if (ctx.data.sessionKey !== expected.session) return null;

  const parts = state.pair.parts;
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > 2) return null;

  const seen = new Set<string>();
  let activeCount = 0;

  for (const part of parts) {
    if (!part || typeof part.id !== 'string' || part.id.length === 0 || seen.has(part.id)) return null;
    seen.add(part.id);
    if (part.id === expected.option) activeCount += 1;
    if (!part.recipe || !part.recipe.scope || !Array.isArray(part.recipe.rows)) return null;
    if (!partScope117(part.recipe.scope, expected, part.id)) return null;
  }

  if (activeCount !== 1) return null;

  if (!state.typed || typeof state.typed.has !== 'function' || typeof state.typed.get !== 'function') {
    return null;
  }

  const catalogFactors = ctx.data.factors;
  const pairFactors = state.pair.factors;
  if (!Array.isArray(catalogFactors) || !Array.isArray(pairFactors)) return null;
  if (catalogFactors.length !== pairFactors.length) return null;
  for (let index = 0; index < pairFactors.length; index += 1) {
    const actual = catalogFactors[index];
    const expected = pairFactors[index];
    if (actual === undefined || expected === undefined) return null;
    if (
      actual.id !== expected.id ||
      actual.label !== expected.label ||
      actual.multiplier !== expected.multiplier ||
      actual.isBase !== expected.isBase ||
      actual.isPromo !== expected.isPromo
    ) {
      return null;
    }
  }
  const factors = [...pairFactors];
  const regularFactors = factors.filter((factor) => factor.isPromo !== true);
  const options: Option117[] = [];
  let allReviewable = true;

  for (const part of parts) {
    const meta = meta117(part, ctx);
    if (meta === null) return null;

    const rows = part.recipe.rows;
    const empty = rows.length === 0;
    const detailLines = optionLines117(rows);
    if (detailLines === null) return null;

    const hasTyped = state.typed.has(part.id);
    let typedRaw = '';
    if (hasTyped) {
      const raw = state.typed.get(part.id);
      if (typeof raw !== 'string') return null;
      typedRaw = raw;
    }

    const lines = rows.map((row: Row117) => row.line);
    let priceResult: PriceResult117 | null = null;

    if (!empty) {
      priceResult = editorPrice117(lines, factors, state.pair.budget, part.intent, part.status);
    }

    let refs: Ref117[] = [];
    let totalAll = null;

    if (!empty) {
      const regularTotals = totals(lines, regularFactors);
      refs = regularTotals.references
        .filter((reference) => reference.isPromo !== true)
        .map((reference) => ({
          id: reference.factorId,
          label: reference.label,
          cents: reference.priceCents,
        }));

      totalAll = regularTotals;
    }

    let final: number | null = null;

    if (!empty) {
      if (hasTyped) {
        const parsed = parseMoney(typedRaw);
        if (parsed !== null && parsed > 0) final = parsed;
      } else if (priceResult !== null) {
        final = priceResult.priceCents;
      }
    }

    let price = '';

    // Descuento v2 en «Revisar precio»: la metadata conserva monto/motivo y la UI muestra
    // final null; nunca se presenta ni emite un cobro negativo/cero. La proyección legacy
    // sigue siendo un fijo positivo válido para Android.
    if (discountReviewPrice117(state, ctx, part.id)) final = null;

    if (!empty || hasTyped) {
      if (hasTyped) {
        price = typedRaw;
      } else if (priceResult !== null) {
        price = formatPesos117(priceResult.priceCents);
      } else if (part.intent.kind === 'fixed') {
        price = formatPesos117(part.intent.cents);
      }
    }

    const discountedBase = discountBaseForEditor117(state, part.id);
    const pricing = discountedBase ?? part.intent;
    const manual = discountedBase !== null ? discountedBase.kind === 'manual' : part.intent.kind === 'fixed' || hasTyped;
    let selected: string | null = null;

    if (!manual && pricing.kind === 'rule') {
      selected = pricing.id;
    } else if (!manual && pricing.kind === 'auto') {
      const base = discountedBase
        ? editorPrice117(lines, factors, state.pair.budget, { kind: 'auto' }, part.status)?.priceCents
        : final;
      const match = refs.find((reference) => reference.cents === base);
      if (match) selected = match.id;
    }

    let check: Check117 | null = null;
    if (!empty && final !== null && totalAll !== null) {
      check = checkFinalPrice(totalAll, final, regularFactors);
    }

    const difference = difference117(check, refs, final, priceResult, state.pair.budget);
    const cost = empty ? 0 : priceResult !== null ? priceResult.costCents : totalAll !== null ? totalAll.costCents : 0;
    const reason = typeof part.intent.reason === 'string' ? part.intent.reason : '';
    const description = typeof part.description === 'string' ? part.description : '';

    const reviewable =
      !empty &&
      part.status === 'ready' &&
      priceResult !== null &&
      priceResult.canAccept &&
      final !== null;

    if (!reviewable) allReviewable = false;

    options.push({
      id: part.id,
      name: meta.name,
      sizeId: meta.sizeId,
      size: meta.size,
      sizes: meta.sizes,
      photo: null,
      attached: part.photoKey !== null && part.photoKey !== '',
      custom: meta.custom,
      cost,
      refs,
      selected,
      price,
      manual,
      difference,
      reason,
      description,
      lines: detailLines,
      final,
    });
  }

  let typedOk = true;
  const partIds = new Set(parts.map((part) => part.id));

  state.typed.forEach((raw: string, id: string) => {
    if (!partIds.has(id)) {
      return;
    }

    const part = parts.find((candidate) => candidate.id === id);
    if (!part) {
      typedOk = false;
      return;
    }

    if (!(part.intent.kind === 'fixed' && part.intent.source === 'typed')) {
      typedOk = false;
      return;
    }

    const parsed = parseMoney(raw);
    if (parsed === null || parsed <= 0 || parsed !== part.intent.cents) {
      typedOk = false;
    }
  });


  return { options, reviewable: allReviewable, typedOk };
}

export function read117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  head: Head117,
): Editor117 | null {
  try {
    if (!head || typeof head.job !== 'string' || typeof head.channel !== 'string' || !Array.isArray(head.channels)) {
      return null;
    }
    if (head.clientName !== null && typeof head.clientName !== 'string') return null;

    const built = build117(state, ctx, expected);
    if (built === null) return null;

    return {
      sessionKey: ctx.data.sessionKey,
      workshop: expected.workshop,
      proposal: expected.proposal,
      options: built.options,
      active: expected.option,
      job: head.job,
      clientName: head.clientName,
      channel: head.channel,
      channels: head.channels,
    };
  } catch {
    return null;
  }
}

export function prepare117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  versionId: string,
): Sent | null {
  try {
    if (typeof versionId !== 'string') return null;

    const built = build117(state, ctx, expected);
    if (built === null || !built.reviewable || !built.typedOk) return null;

    const sent = reviewPair117(state.pair, expected, versionId);
    if (sent === null) return null;
    if (sent.options.length !== built.options.length) return null;
    for (let index = 0; index < built.options.length; index += 1) {
      const sentOption = sent.options[index];
      const displayedOption = built.options[index];
      if (sentOption === undefined || displayedOption === undefined) return null;
      if (sentOption.optionId !== displayedOption.id || sentOption.priceCents !== displayedOption.final) {
        return null;
      }
    }
    return sent;
  } catch {
    return null;
  }
}
