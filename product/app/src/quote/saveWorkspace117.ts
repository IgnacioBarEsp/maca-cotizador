import { reopenEditor117, saveEditor117, type Port117 } from './saveEditor117';
import type { Binding117, Catalog117 } from './openEditor117';
import type { Workspace117 } from './workspace117';
import type { Fields } from '../../../shared/src/protocol/types';
import { transition117, type Details117 } from '../../../shared/src/domain/quote-details117';
import { readPaired117 } from '../../../shared/src/domain/paired-quote117';
import type { StepOptions117 } from './season117';

export type SavedWorkspace117 = { state: Workspace117; base: Fields; status: 'local' };

type Entry117 = 'modelo' | 'cero' | 'presupuesto';
type Channel117 = Details117['channel'];
type Parts117 = Binding117['pair']['parts'];
type Name117 = { option: string; name: string };

const pending = new WeakSet<Workspace117>();
const lineage117: unique symbol = Symbol('lineage117');
type Workspace117Lineage = Workspace117 & { [lineage117]?: object };
const lineage117Base = new WeakMap<object, Fields>();
const issueLineage117 = (base: Fields): object => { const token = {}; lineage117Base.set(token, Object.freeze(base)); return token; };

function isChannel(value: string): value is Channel117 { return value === 'WhatsApp' || value === 'Instagram' || value === 'Mostrador' || value === 'Teléfono'; }

function isEntry(value: unknown): value is Entry117 { return value === 'modelo' || value === 'cero' || value === 'presupuesto'; }

function collectNames(parts: Parts117, names: ReadonlyMap<string, string> | undefined): Name117[] {
  const out: Name117[] = [];
  if (names !== undefined) for (const part of parts) {
    const name = names.get(part.id);
    if (name !== undefined && name.trim() !== '') out.push({ option: part.id, name });
  }
  return out;
}

function retainedNames(parts: Parts117, names: ReadonlyMap<string, string> | undefined): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  if (names !== undefined) for (const part of parts) {
    const name = names.get(part.id);
    if (name !== undefined && name.trim() !== '') out.set(part.id, name);
  }
  return out;
}

function pickWithdrawn(previous: ReturnType<typeof readPaired117>, next: Binding117['pair'], candidate: string | null | undefined): string | undefined {
  if (previous === null || candidate === undefined || candidate === null) return undefined;
  if (previous.parts.length !== 2 || next.parts.length !== 1) return undefined;
  const a = previous.parts[0], b = previous.parts[1], only = next.parts[0];
  if (a === undefined || b === undefined || only === undefined || a.id === b.id) return undefined;
  if (only.id !== a.id && only.id !== b.id) return undefined;
  const gone = only.id === a.id ? b.id : a.id;
  if (candidate.trim() === '' || candidate !== gone || candidate === only.id) return undefined;
  return candidate;
}

export async function saveWorkspace117(
  port: Port117,
  shown: Workspace117,
  current: () => Workspace117 | null,
  base: Fields | null,
): Promise<SavedWorkspace117 | null> {
  if (pending.has(shown)) return null;
  pending.add(shown);
  try {
    if (shown.page !== 'editor' || shown.dialog !== null || shown.undo !== null) return null;
    const token = (shown as Workspace117Lineage)[lineage117];
    if (base === null ? token !== undefined : token === undefined || lineage117Base.get(token) !== base) return null;
    const binding = shown.binding;
    const entry = shown.entry;
    if (binding === null || entry === null) return null;
    const scope = binding.pair.scope;
    if (binding.catalogKey !== shown.ctx.key || scope.workshop !== shown.ctx.data.workshop ||
        scope.session !== shown.ctx.data.sessionKey) return null;
    if (!port.current(shown.ctx) || current() !== shown) return null;
    const channel = shown.channel ?? 'Instagram';
    if (!isChannel(channel)) return null;
    const owner = { workshop: shown.ctx.data.workshop, session: shown.ctx.data.sessionKey, proposal: scope.proposal };
    const previous = base === null ? null : readPaired117(base, owner);
    if (base !== null && previous === null) return null;
    if (previous !== null && (previous.scope.workshop !== owner.workshop ||
        previous.scope.session !== owner.session || previous.scope.proposal !== owner.proposal)) return null;
    if (shown.names) {
        for (const key of shown.names.keys()) {
            if (!binding.pair.parts.some(part => part.id === key)) return null;
        }
    }
    const names = collectNames(binding.pair.parts, shown.names);
    const withdrawn = pickWithdrawn(previous, binding.pair, shown.withdrawn);
    const details: Details117 = { job: shown.job ?? '', channel, names };
    if (withdrawn !== undefined) details.withdrawn = withdrawn;
    if (!transition117(previous, binding.pair, details)) return null;
    const wrapped: Port117 = { ...port, current: (ctx) => port.current(ctx) && current() === shown };
    if (!wrapped.current(shown.ctx)) return null;
    const stored = await saveEditor117(wrapped, shown.ctx, binding, scope, entry, base, details, shown.clientId);
    if (stored === null) return null;
    if (token !== undefined) lineage117Base.delete(token);
    const state: Workspace117Lineage = {
      ...shown,
      binding: stored.state,
      names: retainedNames(stored.state.pair.parts, shown.names),
      withdrawn: null,
      [lineage117]: issueLineage117(stored.base),
    };
    return { state, base: stored.base, status: 'local' };
  } catch {
    return null;
  } finally {
    pending.delete(shown);
  }
}

export async function reopenWorkspace117(
  port: Port117,
  ctx: Catalog117,
  proposal: string,
  options?: StepOptions117,
): Promise<SavedWorkspace117 | null> {
  try {
    const optIn = options?.seasonOptIn117 === true;
    if (!port.current(ctx)) return null;
    const stored = await reopenEditor117(port, ctx, proposal, options);
    if (stored === null || !port.current(ctx)) return null;
    const entry = stored.base.entry;
    if (!isEntry(entry)) return null;
    const details = stored.details;
    if (details !== undefined && !isChannel(details.channel)) return null;
    const names = new Map<string, string>();
    if (details !== undefined) {
      for (const item of details.names) names.set(item.option, item.name);
    }
    const state: Workspace117Lineage = {
      ctx, page: 'editor', binding: stored.state, entry, dialog: null, undo: null,
      job: details?.job ?? '', channel: details?.channel ?? 'Instagram', names, withdrawn: null,
      clientId: typeof stored.base.clientId === 'string' ? stored.base.clientId : null,
      ...(optIn ? { seasonOptIn117: true as const } : {}),
      [lineage117]: issueLineage117(stored.base),
    };
    return { state, base: stored.base, status: 'local' };
  } catch {
    return null;
  }
}
