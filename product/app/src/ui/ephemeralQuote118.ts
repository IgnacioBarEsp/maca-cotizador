import type { Binding117, Catalog117 } from '../quote/openEditor117';
import type { Port117 } from '../quote/saveEditor117';
import type { Workspace117 } from '../quote/workspace117';
import type { Fields } from '../../../shared/src/protocol/types';
import {
  pairedFields117,
  readPaired117,
  type Header117,
} from '../../../shared/src/domain/paired-quote117';
import { transition117, type Details117 } from '../../../shared/src/domain/quote-details117';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { prepareCustomer117 } from '../quote/discount117';

type Scope117 = Binding117['pair']['scope'];

function isEntry(value: unknown): value is Header117['entry'] {
  return value === 'modelo' || value === 'cero' || value === 'presupuesto';
}

function isChannel(value: unknown): value is Details117['channel'] {
  return value === 'WhatsApp' || value === 'Instagram' || value === 'Mostrador' || value === 'Teléfono';
}

function authorOk(author: string): boolean {
  const trimmed = author.trim();
  return trimmed.length > 0 && trimmed !== 'local';
}

function nonBlankTrimmed(value: string): boolean {
  return value.length > 0 && value === value.trim();
}

function hasOwn(fields: Fields, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(fields, key);
}

function collectNames(
  parts: NonNullable<Workspace117['binding']>['pair']['parts'],
  names: ReadonlyMap<string, string> | undefined,
): readonly { option: string; name: string }[] {
  const out: { option: string; name: string }[] = [];
  if (names !== undefined) {
    for (const part of parts) {
      const name = names.get(part.id);
      if (name !== undefined && name.trim() !== '') out.push({ option: part.id, name });
    }
  }
  return out;
}

function pickWithdrawn(
  previous: ReturnType<typeof readPaired117>,
  next: NonNullable<Workspace117['binding']>['pair'],
  candidate: string | null | undefined,
): string | undefined {
  if (previous === null || candidate === undefined || candidate === null) return undefined;
  if (previous.parts.length !== 2 || next.parts.length !== 1) return undefined;
  const a = previous.parts[0];
  const b = previous.parts[1];
  const only = next.parts[0];
  if (a === undefined || b === undefined || only === undefined || a.id === b.id) return undefined;
  if (only.id !== a.id && only.id !== b.id) return undefined;
  const gone = only.id === a.id ? b.id : a.id;
  if (candidate.trim() === '' || candidate !== gone || candidate === only.id) return undefined;
  return candidate;
}

/**
 * Construye el DTO base de la cotización actual en memoria, sin escribir en el store ni en el engine.
 * Reutiliza los mismos validadores puros que saveWorkspace117/saveEditor117: prepareCustomer117,
 * pairedFields117/readPaired117, transition117 y validateRecord. No reserva folio ni muta el borrador.
 */
export async function ephemeralQuoteBase118(
  port: Port117,
  ctx: Catalog117,
  state: Workspace117,
  base: Fields | null,
): Promise<Fields | null> {
  try {
    if (state.page !== 'editor') return null;
    const binding = state.binding;
    if (binding === null || binding === undefined) return null;
    const entry = state.entry;
    if (!isEntry(entry)) return null;
    const scope: Scope117 = binding.pair.scope;
    const workshop = ctx.data.workshop;
    const session = ctx.data.sessionKey;
    const proposal = scope.proposal;
    const author = port.deps.author;
    if (!authorOk(author)) return null;
    if (!nonBlankTrimmed(workshop) || !nonBlankTrimmed(proposal)) return null;
    if (scope.workshop !== workshop || scope.session !== session) return null;
    if (binding.catalogKey !== ctx.key || state.ctx.key !== ctx.key) return null;
    if (!port.current(ctx)) return null;
    if (prepareCustomer117(binding, ctx, scope, 'check') === null) return null;

    const channel = state.channel ?? 'Instagram';
    if (!isChannel(channel)) return null;
    if (state.names !== undefined) {
      for (const key of state.names.keys()) {
        if (!binding.pair.parts.some((part) => part.id === key)) return null;
      }
    }
    const names = collectNames(binding.pair.parts, state.names);
    const owner = { workshop, proposal, session };
    const previous = base === null ? null : readPaired117(base, owner);
    if (base !== null && previous === null) return null;
    if (previous !== null && (
      previous.scope.workshop !== workshop
      || previous.scope.session !== session
      || previous.scope.proposal !== proposal
    )) return null;

    const withdrawn = pickWithdrawn(previous, binding.pair, state.withdrawn);
    const details: Details117 = { job: state.job ?? '', channel, names };
    if (withdrawn !== undefined) details.withdrawn = withdrawn;
    if (!transition117(previous, binding.pair, details)) return null;

    const clientId = state.clientId;
    const hasBaseClient = base !== null && hasOwn(base, 'clientId');
    const baseClient = hasBaseClient && base !== null ? base['clientId'] : undefined;
    const effectiveClient = clientId !== undefined
      ? clientId
      : (hasBaseClient
          ? (typeof baseClient === 'string' || baseClient === null ? baseClient : undefined)
          : undefined);
    const applyClient = (fields: Fields): void => {
      if (clientId === null) {
        if (hasBaseClient) fields['clientId'] = null;
        return;
      }
      if (typeof effectiveClient === 'string') {
        fields['clientId'] = effectiveClient;
        return;
      }
      if (clientId === undefined && hasBaseClient && base !== null && effectiveClient !== undefined) {
        fields['clientId'] = effectiveClient;
      }
    };
    if (typeof effectiveClient === 'string') {
      const row = await port.deps.store.getRecord('client', effectiveClient);
      if (!port.current(ctx)) return null;
      if (
        !row
        || row.deleted
        || validateRecord('client', row.fields) !== null
        || row.fields.mergedInto != null
        || row.fields.anonymizedAt != null
      ) return null;
    }

    const optIn = hasOwn(binding as unknown as Fields, 'useSeasonPrices');
    const seasonPrices = (binding as unknown as { useSeasonPrices?: unknown }).useSeasonPrices;
    let fields: Fields | null;
    if (base === null) {
      const season = optIn ? seasonPrices : ctx.data.season;
      if (optIn && typeof seasonPrices !== 'boolean') return null;
      if (typeof season !== 'boolean') return null;
      fields = pairedFields117(
        binding.pair,
        scope,
        { createdBy: author, createdAt: port.deps.now(), entry, useSeasonPrices: season },
        details,
      );
      if (fields === null) return null;
    } else {
      const oldEntry = base['entry'];
      const oldSeason = base['useSeasonPrices'];
      const createdBy = base['createdBy'];
      const createdAt = base['createdAt'];
      if (!isEntry(oldEntry) || oldEntry !== entry) return null;
      if (typeof oldSeason !== 'boolean') return null;
      if (optIn) {
        if (typeof seasonPrices !== 'boolean') return null;
      } else if (oldSeason !== ctx.data.season) {
        return null;
      }
      const season = optIn ? seasonPrices : oldSeason;
      if (typeof season !== 'boolean') return null;
      if (
        typeof createdBy !== 'string'
        || !authorOk(createdBy)
        || typeof createdAt !== 'string'
        || createdAt.trim() === ''
      ) return null;
      fields = pairedFields117(
        binding.pair,
        scope,
        { createdBy, createdAt, entry: oldEntry, useSeasonPrices: season },
        details,
      );
      if (fields === null) return null;
    }

    applyClient(fields);
    if (base !== null) {
      if (hasOwn(base, 'imageKeys') && !hasOwn(fields, 'imageKeys')) {
        fields['imageKeys'] = '[]';
        fields['imageNotes'] = '{}';
      }
      if (hasOwn(base, 'answer117') && !hasOwn(fields, 'answer117')) fields['answer117'] = null;
      if (hasOwn(base, 'sent117') && !hasOwn(fields, 'sent117')) fields['sent117'] = null;
      if (hasOwn(base, 'sentAt') && !hasOwn(fields, 'sentAt')) fields['sentAt'] = null;
      if (hasOwn(base, 'validUntil') && !hasOwn(fields, 'validUntil')) fields['validUntil'] = null;
    }
    if (validateRecord('quote', fields) !== null) return null;
    const saved = readPaired117(fields, owner);
    if (saved === null) return null;
    if (previous !== null && !transition117(previous, saved, saved.details)) return null;
    if (!port.current(ctx)) return null;
    return fields;
  } catch {
    return null;
  }
}
