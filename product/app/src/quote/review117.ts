import type { Confirmation117, Selection117 } from '../../../shared/src/domain/confirmation117';
import { readSentFields117 } from '../../../shared/src/domain/sent-fields117';
import { readPaired117 } from '../../../shared/src/domain/paired-quote117';
import { reviewPair117 } from '../../../shared/src/domain/quote-options117';
import { readDeliveryRules, shownShifts } from '../../../shared/src/domain/delivery';
import { validUntilFor, DEFAULT_QUOTE_VALID_DAYS } from '../../../shared/src/domain/quote';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import type { ReviewProps117 } from '../ui/reviewProps117';

export type Review117 = {
  version: string; percent: number; terms: string; how: Confirmation117['how'];
  folio: string | null; expiry: string; sent: boolean;
  parts: readonly {
    option: string; name: string; size: string; description: string; priceCents: number;
    attached: string | null; catalog: string | null; chosen: string | null; source: Selection117['source'];
  }[];
};
type Part117 = Review117['parts'][number];
type StoreRec = { fields?: unknown; deleted?: unknown; deletedAt?: unknown; isDeleted?: unknown };
const HEX32 = /^[0-9a-f]{32}$/i;
const fieldsOf = (rec: unknown): Record<string, unknown> | null => {
  if (!rec || typeof rec !== 'object') return null;
  const r = rec as StoreRec;
  if (r.deleted === true || r.isDeleted === true || (r.deletedAt !== null && r.deletedAt !== undefined && r.deletedAt !== false && r.deletedAt !== '')) return null;
  return r.fields && typeof r.fields === 'object' ? (r.fields as Record<string, unknown>) : null;
};
const namesOf = (details: unknown): readonly { option: string; name: string }[] => {
  const names = (details as { names?: unknown }).names;
  return Array.isArray(names) ? (names as readonly { option: string; name: string }[]) : [];
};
const nameFor = (names: readonly { option: string; name: string }[], option: string): string =>
  names.find((n) => n.option === option)?.name ?? 'Ramo a medida';
const leadText = (hours: number): string => {
  if (hours % 24 === 0) { const d = hours / 24; return `${d} ${d === 1 ? 'día' : 'días'} de anticipación`; }
  return `${hours} ${hours === 1 ? 'hora' : 'horas'} de anticipación`;
};
const termsFor = (percent: number, rules: ReturnType<typeof readDeliveryRules>, leadTimeHours: number, settleBeforeShipping: boolean): string => {
  const labels = shownShifts(rules.shifts).map((s) => s.label).join(', ');
  const zones = rules.zones.map((z) => z.name).join(', ');
  return [
    `Para apartar pedimos ${percent} % de anticipo y ${leadText(leadTimeHours)}.`,
    labels ? `Turnos de entrega: ${labels}.` : '',
    zones ? `Zonas de entrega · ${zones}.` : 'Confirma la zona de entrega con el taller.',
    settleBeforeShipping ? 'Liquida antes de la entrega.' : '',
    'Para recoger, presenta el nombre y el folio.',
  ].filter((x) => x.length > 0).join(' ');
};
export async function readReview117(props: ReviewProps117): Promise<Review117 | null> {
  try {
    const { port, ctx, base } = props;
    const live = (): boolean => props.current() && port.current(ctx);
    if (!live()) return null;
    const owner = { workshop: ctx.data.workshop, proposal: props.proposal, session: ctx.data.sessionKey };
const sizeLabel = (model: string | null, size: string | null): string => {
  // #597 · La talla base de un modelo tiene id null («Normal» o su nombre); solo el ramo a medida es «Único».
  if (model !== null) {
    for (const b of ctx.data.bouquets) if (b.id === model) for (const s of b.sizes) if (s.id === size) return s.label;
  }
  return 'Único';
};
    if (base.status === 'enviada') {
      const sent = readSentFields117(base, owner);
      if (!sent || !sent.pair.details) return null;
      const expiry = (base as unknown as { validUntil?: unknown }).validUntil;
      if (typeof expiry !== 'string' || expiry.length === 0) return null;
      const version = sent.confirmation.version;
      const priced = reviewPair117(sent.pair, sent.pair.scope, version);
      if (!priced || priced.options.length !== sent.pair.parts.length || sent.confirmation.options.length !== sent.pair.parts.length) return null;
      const names = namesOf(sent.pair.details);
      const parts: Part117[] = [];
      for (let i = 0; i < sent.pair.parts.length; i++) {
        const part = sent.pair.parts[i]; const price = priced.options[i]; const sel = sent.confirmation.options[i];
        if (!part || !price || !sel || price.optionId !== part.id || sel.option !== part.id) return null;
        parts.push({ option: part.id, name: nameFor(names, part.id), size: sel.size, description: part.description, priceCents: price.priceCents, attached: part.photoKey, catalog: sel.source === 'catalog' ? sel.key : null, chosen: sel.source === 'chosen' ? sel.key : null, source: sel.source });
      }
      if (!live()) return null;
      const c = sent.confirmation;
      return { version, percent: c.percent, terms: c.terms, how: c.how, folio: c.folio, expiry, sent: true, parts };
    }
    if (base.status !== 'borrador') return null;
    const pair = readPaired117(base, owner);
    if (!pair || !pair.details) return null;
    const newVersion = port.deps.newId();
    if (!live()) return null;
    const setting = await port.deps.store.getRecord('setting', SETTING_ID);
    if (!live()) return null;
    const sf = fieldsOf(setting);
    if (!sf) return null;
    const percent = sf.depositPercent;
    if (typeof percent !== 'number' || !Number.isFinite(percent)) return null;
    const priced = reviewPair117(pair, pair.scope, newVersion);
    if (!priced || priced.options.length !== pair.parts.length) return null;
    const rawValidDays = sf.quoteValidDays;
    const validDays = typeof rawValidDays === 'number' && Number.isInteger(rawValidDays) && rawValidDays >= 1 && rawValidDays <= 60 ? rawValidDays : DEFAULT_QUOTE_VALID_DAYS;
    const expiry = validUntilFor(new Date(port.deps.now()), validDays);
    if (typeof expiry !== 'string' || expiry.length === 0) return null;
    const leadTimeHours = sf.leadTimeHours;
    if (typeof leadTimeHours !== 'number' || !Number.isInteger(leadTimeHours)) return null;
    const settleBeforeShipping = sf.settleBeforeShipping;
    if (typeof settleBeforeShipping !== 'boolean') return null;
    const terms = termsFor(percent, readDeliveryRules(sf), leadTimeHours, settleBeforeShipping);
    const names = namesOf(pair.details);
    const privateKeys = new Set<string>();
    for (const p of pair.parts) if (p.photoKey !== null) privateKeys.add(p.photoKey);
    const parts: Part117[] = [];
    for (let i = 0; i < pair.parts.length; i++) {
      const part = pair.parts[i]; const price = priced.options[i];
      if (!part || !price || price.optionId !== part.id) return null;
      let catalog: string | null = null;
      if (part.model !== null) {
        const rec = await port.deps.store.getRecord('model', part.model);
        if (!live()) return null;
        const key = fieldsOf(rec)?.photoKey;
        if (typeof key === 'string' && HEX32.test(key) && !privateKeys.has(key)) catalog = key;
      }
      parts.push({ option: part.id, name: nameFor(names, part.id), size: sizeLabel(part.model, part.size), description: part.description, priceCents: price.priceCents, attached: part.photoKey, catalog, chosen: null, source: catalog ? 'catalog' : 'none' });
    }
    if (!live()) return null;
    return { version: newVersion, percent, terms, how: 'En el mensaje', folio: null, expiry, sent: false, parts };
  } catch { return null; }
}
