import { useEffect, useRef, useState } from 'react';
import { QuoteHome117 as QuoteHomeScreen117 } from '../../src/ui/QuoteHomeScreen117';
import { BudgetScreen117 } from '../../src/ui/BudgetScreen117';
import { EditorScreen117 } from '../../src/ui/EditorScreen117';
import { current117, event117 } from '../../src/ui/editor117';
import type { Editor117, Event117, Kind117, Option117 } from '../../src/ui/editor117';
import { mxn117, type BudgetData117 } from '../../src/ui/budgetPanel117';
import { WorkshopFrame117 } from '../../src/ui/WorkshopFrame117';
import { createHomeData117 } from './QuoteHome117Fixture';
import { View } from 'react-native';
import { EditorUndo117 } from '../../src/ui/EditorUndo117';
type Mode117 = 'home' | 'budget' | 'editor';
type Prev117 = 'home' | 'budget';
type Query117 = { night: boolean; scale: number; mode: Mode117; two: boolean; empty: boolean };
type State117 = { mode: Mode117; prev: Prev117; draft: Editor117; workshop: string; budget?: number | null };
type Line117 = Option117['lines'][number];
type Open117 = { kind: string; id: string | null; sizeId: string | null | undefined; cents: number | null; amountCents: number | null; priceCents: number | null };
type LabOption117 = Option117 & { explicit?: boolean };
function isExplicit117(opt: Option117): boolean { return (opt as LabOption117).explicit === true; }
function clearExplicit117(opt: Option117): Option117 { const next: LabOption117 = { ...opt }; delete next.explicit; return next; }

const CHANNELS117: readonly string[] = ['Instagram', 'WhatsApp', 'Visita'];
const BUDGET117 = 40000;
const TEXT117: ReadonlySet<Kind117> = new Set<Kind117>(['job', 'name', 'price', 'reason', 'description']);
const noop117 = (): void => {};

function readQuery117(): Query117 {
  const search = typeof location === 'undefined' ? '' : location.search;
  const p = new URLSearchParams(search);
  const m = p.get('mode');
  return {
    night: p.get('night') === '1',
    scale: p.get('scale') === '2' ? 2 : 1,
    mode: m === 'home' || m === 'budget' || m === 'editor' ? m : 'editor',
    two: p.get('two') === '1',
    empty: p.get('empty') === '1',
  };
}

function writeActions117(actions: readonly Event117[]): void {
  if (typeof document !== 'undefined' && document.body) {
    document.body.dataset.actions = JSON.stringify(actions);
  }
}

function unit117(id: string): number {
  return id === 's1' ? 200 : id === 's2' ? 300 : 0;
}

function qtyN117(qty: string): number {
  const raw = qty.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(raw)) return 0;
  const n = Number(raw);
  return Number.isFinite(n) && n <= 9999 ? n : 0;
}

function clampQty117(_id: string, n: number, _sizeId: string | null): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(Math.min(n, 9999) * 100) / 100;
}

function lineCents117(id: string, qty: string): number {
  const hundredths = Math.round(qtyN117(qty) * 100);
  return Math.round((hundredths * unit117(id)) / 100);
}
function detail117(id: string, qty: string): string {
  const u = unit117(id);
  return `${mxn117(u)} / pieza · ${mxn117(lineCents117(id, qty))}`;
}

function line117(id: string, name: string, qty: string): Line117 {
  return { id, name, qty, detail: detail117(id, qty) };
}

function refs117(cost: number): Option117['refs'] {
  return [
    { id: 'p', label: '+160 %', cents: Math.round((cost * 260) / 100) },
    { id: 'm', label: '+80 %', cents: Math.round((cost * 180) / 100) },
    { id: 'l', label: '+75 %', cents: Math.round((cost * 175) / 100) },
  ];
}

function price117(cents: number): string {
  return String(Math.round(cents) / 100);
}

function parse117(value: string): number | null {
  const t = value.trim().replace(',', '.');
  return /^\d+(?:\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
}

function factor117(label: string): number {
  const m = /(\d+(?:[.,]\d+)?)/.exec(label);
  const n = m?.[1];
  if (!n) return NaN;
  const v = Number(n.replace(',', '.'));
  return Number.isFinite(v) ? 1 + v / 100 : NaN;
}

function diff117(opt: Option117): string {
  if (opt.manual || !opt.selected || opt.final === null) return '';
  const ref = opt.refs.find((r) => r.id === opt.selected);
  if (!ref) return '';
  const f = factor117(ref.label);
  if (!Number.isFinite(f) || f <= 0) return '';
  return `Precio efectivo ×${f.toFixed(2)} · Igual a «${ref.label}»`;
}

function budgetLine117(budget: number, opt: Option117): string {
  const base = `Presupuesto de ${mxn117(budget)}.`;
  if (opt.final === null) return base;
  const rest = budget - opt.final;
  const tail = rest >= 0 ? `Quedan ${mxn117(rest)}.` : `Excede por ${mxn117(-rest)}.`;
  return `${base} ${tail}`;
}

function displayDraft117(draft: Editor117, budget: number | null | undefined): Editor117 {
  if (budget === null || budget === undefined) return draft;
  const active = draft.options.find((o) => o.id === draft.active);
  if (!active) return draft;
  let actual = active;
  if (!active.manual && !isExplicit117(active)) {
    const normal = active.refs[0];
    if (normal) {
      const minimum = active.refs.reduce((min, r) => Math.min(min, r.cents), normal.cents);
      const final = budget >= minimum ? Math.min(normal.cents, budget) : normal.cents;
      const match = active.refs.find((r) => r.cents === final);
      actual = { ...active, selected: match?.id ?? null, price: price117(final), final };
    }
  }
  const difference = diff117(actual);
  const line = budgetLine117(budget, actual);
  const shown = difference ? `${difference}\n\n${line}` : line;
  return {
    ...draft,
    options: draft.options.map((o) => (o.id === draft.active ? { ...actual, difference: shown } : o)),
  };
}

function recalc117(opt: Option117, lines: Option117['lines']): Option117 {
  const cost = lines.reduce((sum, l) => sum + lineCents117(l.id, l.qty), 0);
  const refs = lines.length > 0 || opt.refs.length > 0 ? refs117(cost) : [];
  if (opt.manual) {
    return { ...opt, lines, cost, refs, selected: null, final: parse117(opt.price), difference: '' };
  }
  const wanted = isExplicit117(opt) ? opt.selected : null;
  const selected = wanted && refs.some((r) => r.id === wanted) ? wanted : (refs[0]?.id ?? null);
  const ref = refs.find((r) => r.id === selected);
  if (!ref) {
    const next = { ...opt, lines, cost, refs, selected: null, price: '', manual: false, final: null };
    return { ...next, difference: '' };
  }
  const next = { ...opt, lines, cost, refs, selected: ref.id, manual: false, price: price117(ref.cents), final: ref.cents };
  return { ...next, difference: diff117(next) };
}

function override117(opt: Option117, cents: number | null): Option117 {
  if (cents === null) return opt;
  const ref = opt.refs.find((r) => r.cents === cents);
  const next: Option117 = {
    ...opt,
    final: cents,
    price: price117(cents),
    selected: ref ? ref.id : null,
    manual: false,
  };
  return { ...next, difference: diff117(next) };
}

function aOption117(sizeId: string | null = 'g', cents: number | null = null): Option117 {
  const normal = sizeId === null;
  const lines: Line117[] = normal
    ? [line117('s1', 'Rosa roja', '2')]
    : [line117('s1', 'Rosa roja', '3'), line117('s2', 'Lirio', '2')];
  const seed: Option117 = {
    id: 'A', name: 'Aurora', sizeId: normal ? null : 'g', size: normal ? 'Normal' : 'Grande',
    sizes: [{ id: null, label: 'Normal' }, { id: 'g', label: 'Grande' }],
    photo: null, attached: false, custom: false, cost: 0, refs: [], selected: 'p', price: '',
    manual: false, difference: '', reason: '', description: '', lines, final: null,
  };
  return override117(recalc117(seed, lines), cents);
}

function bOption117(cents: number | null = null): Option117 {
  const lines: Line117[] = [line117('s2', 'Lirio', '1')];
  const seed: Option117 = {
    id: 'B', name: 'Brisa', sizeId: null, size: 'Normal', sizes: [{ id: null, label: 'Normal' }],
    photo: null, attached: false, custom: false, cost: 0, refs: [], selected: 'p', price: '',
    manual: false, difference: '', reason: '', description: '', lines, final: null,
  };
  return override117(recalc117(seed, lines), cents);
}

function customA117(): Option117 {
  return {
    id: 'A', name: '', sizeId: null, size: 'Único', sizes: [{ id: null, label: 'Único' }],
    photo: null, attached: false, custom: true, cost: 0, refs: [], selected: null, price: '',
    manual: false, difference: '', reason: '', description: '', lines: [], final: null,
  };
}

function draft117(workshop: string, options: Option117[], active: string): Editor117 {
  return {
    sessionKey: `lab:${workshop}`, workshop, proposal: 'q', options, active,
    job: '', clientName: null, channel: 'Instagram', channels: CHANNELS117,
  };
}

function freshDraft117(workshop: string, q: Query117): Editor117 {
  const options: Option117[] = [q.empty ? customA117() : aOption117('g')];
  let active = 'A';
  if (q.two) {
    options.push(bOption117(null));
    active = 'B';
  }
  return draft117(workshop, options, active);
}

function customDraft117(workshop: string): Editor117 {
  return draft117(workshop, [customA117()], 'A');
}

function bouquetDraft117(workshop: string, id: string | null, sizeId: string | null | undefined, cents: number | null): Editor117 {
  const second = id === 'b2' || id === 'B';
  if (second) return draft117(workshop, [bOption117(cents)], 'B');
  return draft117(workshop, [aOption117(sizeId === null ? null : 'g', cents)], 'A');
}

function freshState117(workshop: string, q: Query117): State117 {
  return {
    mode: q.mode, prev: 'home', draft: freshDraft117(workshop, q), workshop,
    budget: q.mode === 'editor' ? BUDGET117 : null,
  };
}

function sizedLines117(opt: Option117, sid: string | null): Option117['lines'] {
  if (opt.id !== 'A' || opt.custom) return opt.lines;
  return sid === null
    ? [line117('s1', 'Rosa roja', '2')]
    : [line117('s1', 'Rosa roja', '3'), line117('s2', 'Lirio', '2')];
}

function put117(draft: Editor117, opt: Option117): Editor117 {
  return { ...draft, options: draft.options.map((o) => (o.id === opt.id ? opt : o)) };
}

function apply117(draft: Editor117, kind: Kind117, id?: string | null, value?: string): Editor117 {
  const opt = current117(draft);
  if (kind === 'option') return id ? { ...draft, active: id } : draft;
  if (kind === 'compare') {
    if (draft.options.length !== 1) return draft;
    const only = draft.options[0];
    if (!only) return draft;
    return only.id === 'B'
      ? { ...draft, options: [...draft.options, aOption117(null)], active: 'A' }
      : { ...draft, options: [...draft.options, bOption117(null)], active: 'B' };
  }
  if (kind === 'removeOpt') {
    if (draft.options.length !== 2) return draft;
    const active = draft.options.find((o) => o.id === draft.active);
    const other = draft.options.find((o) => o.id !== draft.active);
    if (!active || !other) return draft;
    return { ...draft, options: draft.options.filter((o) => o.id !== draft.active), active: other.id };
  }
  if (kind === 'channel') return id ? { ...draft, channel: id } : draft;
  if (kind === 'job') return { ...draft, job: value ?? draft.job };
  if (!opt) return draft;
  if (kind === 'name') return put117(draft, { ...opt, name: value ?? opt.name });
  if (kind === 'reason') return put117(draft, { ...opt, reason: value ?? opt.reason });
  if (kind === 'description') return put117(draft, { ...opt, description: value ?? opt.description });
  if (kind === 'photo') return put117(draft, { ...opt, attached: true, photo: null });
  if (kind === 'noPhoto') return put117(draft, { ...opt, attached: false, photo: null });
  if (kind === 'rule') {
    const ref = opt.refs.find((r) => r.id === id);
    if (!ref) return draft;
    const next = { ...opt, selected: ref.id, manual: false, price: price117(ref.cents), final: ref.cents, difference: '', explicit: true };
    return put117(draft, { ...next, difference: diff117(next) });
  }
  if (kind === 'price') {
    const price = value ?? '';
    const next = { ...opt, manual: true, selected: null, price, final: parse117(price), difference: '', explicit: true };
    return put117(draft, next);
  }
  if (kind === 'auto') {
    const base = clearExplicit117(opt);
    const refs = base.refs.length > 0 ? base.refs : (base.lines.length > 0 ? refs117(base.cost) : []);
    if (refs.length === 0) {
      return put117(draft, { ...base, manual: false, selected: null, price: '', final: null, difference: '' });
    }
    const ref = refs[0];
    if (!ref) return draft;
    const next = { ...base, refs, selected: ref.id, manual: false, price: price117(ref.cents), final: ref.cents, difference: '' };
    return put117(draft, { ...next, difference: diff117(next) });
  }
  if (kind === 'size') {
    const sid = id ?? null;
    if (sid === opt.sizeId) return draft;
    const size = opt.sizes.find((s) => s.id === sid);
    if (!size) return draft;
    const lines = sizedLines117(opt, sid);
    return put117(draft, recalc117({ ...opt, sizeId: sid, size: size.label, lines }, lines));
  }
  if (kind === 'qty' || kind === 'plus' || kind === 'minus') {
    const line = opt.lines.find((l) => l.id === id);
    if (!line) return draft;
    let q: string | null = line.qty;
    if (kind === 'qty') {
      const raw = (value ?? '').trim();
      if (raw === '') {
        q = '';
      } else {
        const normalized = raw.replace(',', '.');
        if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(normalized)) return draft;
        const n = Number(normalized);
        if (!Number.isFinite(n) || n > 9999) return draft;
        q = n === 0 ? null : raw;
      }
    } else {
      const n = qtyN117(line.qty) + (kind === 'plus' ? 1 : -1);
      const clamped = clampQty117(line.id, n, opt.sizeId);
      q = clamped === 0 ? null : String(clamped);
    }
    const nextQ = q;
    if (nextQ === null) {
      const lines = opt.lines.filter((l) => l.id !== line.id);
      return put117(draft, recalc117(opt, lines));
    }
    const lines = opt.lines.map((l) => {
      const lq = l.id === line.id ? nextQ : l.qty;
      return { ...l, qty: lq, detail: detail117(l.id, lq) };
    });
    return put117(draft, recalc117(opt, lines));
  }
  return draft;
}

function rec117(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : null;
}

function text117(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

function cents117(o: Record<string, unknown> | null): number | null {
  if (!o) return null;
  for (const k of ['priceCents', 'amountCents', 'costCents', 'cents', 'amount']) {
    const n = o[k];
    if (typeof n === 'number' && Number.isFinite(n)) return Math.round(n);
  }
  return null;
}

function exactCents117(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null;
}

function action117(raw: unknown): Open117 | null {
  if (typeof raw === 'string') return { kind: raw, id: null, sizeId: undefined, cents: null, amountCents: null, priceCents: null };
  const root = rec117(raw);
  if (!root) return null;
  const nested = rec117(root['action']);
  const src = nested ?? root;
  const bucket = rec117(src['bouquet']) ?? rec117(root['bouquet']);
  const kind = text117(src['kind']) ?? text117(src['type']) ?? text117(root['kind']) ?? text117(root['type'])
    ?? text117(root['action']) ?? '';
  if (!kind) return null;
  const id = text117(bucket?.['id']) ?? text117(src['id']) ?? text117(root['id'])
    ?? text117(src['bouquet']) ?? text117(root['bouquet']);
  const sizeRaw = bucket && 'sizeId' in bucket
    ? bucket['sizeId']
    : (src && 'sizeId' in src ? src['sizeId'] : undefined);
  const sizeId = sizeRaw === null ? null : (typeof sizeRaw === 'string' ? sizeRaw : undefined);
  const amountCents = exactCents117(src['amountCents']) ?? exactCents117(root['amountCents']);
  const priceCents = exactCents117(bucket?.['priceCents']) ?? exactCents117(src['priceCents']) ?? exactCents117(root['priceCents']);
  return { kind, id, sizeId, cents: cents117(bucket) ?? cents117(src) ?? cents117(root), amountCents, priceCents };
}

function budgetData117(workshop: string): BudgetData117 {
  const home = createHomeData117({ sessionKey: `lab:${workshop}`, dateLabel: 'Hoy', save: 'local', state: 'filled' });
  return { ...home, workshop, factors: [{ id: 'p', label: '+160 %', multiplier: '2.6', isBase: true }, { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false }, { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false }], sales: [] };
}

export function Editor117Fixture({ Gate: _Gate }: { Gate: unknown }) {
  const [q] = useState<Query117>(readQuery117);
  const [state, setState] = useState<State117>(() => freshState117('W', q));
  const stateRef = useRef(state);
  stateRef.current = state;
  const actionsRef = useRef<Event117[]>([]);
  const [pending, setPending] = useState<{ before: Editor117; after: Editor117; label: string } | null>(null);

  const commit = (next: State117): void => {
    stateRef.current = next;
    setState(next);
  };

  useEffect(() => {
    writeActions117(actionsRef.current);
    const host = globalThis as unknown as {
      addEventListener?: (type: string, cb: (ev: unknown) => void) => void;
      removeEventListener?: (type: string, cb: (ev: unknown) => void) => void;
    };
    if (!host.addEventListener || !host.removeEventListener) return;
    const onSession = (ev: unknown): void => {
      const root = rec117(ev);
      const detail = rec117(root?.['detail']) ?? root;
      const raw = text117(detail?.['workshop']) ?? text117(detail?.['sessionKey'])
        ?? text117(detail?.['session']) ?? text117(root?.['detail']) ?? 'Z';
      const clean = raw.replace(/^lab:/, '');
      const workshop = !clean || clean === 'W' ? 'Z' : clean;
      commit(freshState117(workshop, q));
      setPending(null);
      actionsRef.current = [];
      writeActions117([]);
    };
    host.addEventListener('lab-session', onSession);
    return () => { host.removeEventListener?.('lab-session', onSession); };
  }, [q]);

  const emit = (event: Event117): void => {
    const s = stateRef.current;
    const cur = stateRef.current.draft;
    if (event.workshop !== cur.workshop || event.sessionKey !== cur.sessionKey
      || event.proposal !== cur.proposal || event.option !== cur.active) return;
    const env = event117(s.draft, event.kind, event.id, event.value);
    if (!env) return;
    const actions = [...actionsRef.current, env];
    actionsRef.current = actions;
    writeActions117(actions);
    if (event.kind === 'back') {
      setPending(null);
      commit({ ...s, mode: s.prev, prev: 'home' });
      return;
    }
    const d = apply117(s.draft, event.kind, event.id, event.value);
    if (d === s.draft) return;
    setPending(null);
    commit({ ...s, draft: d });
    const before = current117(s.draft)?.lines ?? [];
    const after = current117(d)?.lines ?? [];
    if ((event.kind === 'qty' || event.kind === 'minus') && after.length < before.length) {
      const line = before.find(l => !after.some(n => n.id === l.id));
      if (line) setPending({ before: s.draft, after: d, label: 'Quitaste ' + line.name });
    } else if (event.kind === 'noPhoto') {
      setPending({ before: s.draft, after: d, label: 'Foto retirada' });
    } else if (event.kind === 'removeOpt') {
      setPending({ before: s.draft, after: d, label: 'Opción retirada' });
    }
  };

  const homeOpen = (raw: unknown): void => {
    const s = stateRef.current;
    const a = action117(raw);
    if (!a) return;
    if (a.kind === 'budget') {
      commit({ ...s, mode: 'budget', prev: 'home', budget: null });
      return;
    }
    if (a.kind === 'start' || a.kind === 'custom') {
      commit({ mode: 'editor', prev: 'home', draft: customDraft117(s.workshop), workshop: s.workshop, budget: null });
      return;
    }
    if (a.kind === 'bouquet') {
      commit({
        mode: 'editor', prev: 'home', workshop: s.workshop, budget: null,
        draft: bouquetDraft117(s.workshop, a.id, a.sizeId, a.priceCents),
      });
      return;
    }
    if (a.kind === 'back') commit({ ...s, mode: 'home', prev: 'home', budget: null });
  };

  const budgetOpen = (raw: unknown): void => {
    const s = stateRef.current;
    const a = action117(raw);
    if (!a) return;
    if (a.kind === 'back') {
      commit({ ...s, mode: 'home', prev: 'home', budget: null });
      return;
    }
    if (a.kind === 'start' || a.kind === 'custom') {
      commit({ mode: 'editor', prev: 'budget', draft: customDraft117(s.workshop), workshop: s.workshop, budget: a.amountCents });
      return;
    }
    if (a.kind === 'bouquet') {
      commit({
        mode: 'editor', prev: 'budget', workshop: s.workshop, budget: a.amountCents,
        draft: bouquetDraft117(s.workshop, a.id, a.sizeId, a.priceCents),
      });
    }
  };

  const homeData = createHomeData117({
    sessionKey: `lab:${state.workshop}`, dateLabel: 'Hoy', save: 'local', state: 'filled',
  });

  return (
    <WorkshopFrame117
      current="home"
      night={q.night}
      textScale={q.scale}
      reducedMotion={true}
      accountName={null}
      alerts={0}
      late={0}
      onOpen={noop117}
    >
      {state.mode === 'home' && (
        <QuoteHomeScreen117
          key={homeData.sessionKey}
          data={homeData}
          night={q.night}
          textScale={q.scale}
          onOpen={homeOpen}
        />
      )}
      {(state.mode === 'budget' || state.mode === 'editor') && (
        <View style={state.mode === 'budget' ? { flex: 1 } : { display: 'none' }}>
          <BudgetScreen117
            data={budgetData117(state.workshop)}
            night={q.night}
            textScale={q.scale}
            onOpen={budgetOpen}
          />
        </View>
      )}
      {state.mode === 'editor' && (
        <View style={{ flex: 1 }}>
          <EditorScreen117
            draft={displayDraft117(state.draft, state.budget)}
            night={q.night}
            textScale={q.scale}
            onEvent={emit}
          />
          {pending && state.draft === pending.after ? (
            <EditorUndo117
              key={actionsRef.current.length}
              night={q.night}
              textScale={q.scale}
              label={pending.label}
              onUndo={() => {
                if (stateRef.current.draft !== pending.after) return;
                commit({ ...stateRef.current, draft: pending.before });
                setPending(null);
              }}
              onExpire={() => setPending(null)}
            />
          ) : null}
        </View>
      )}
    </WorkshopFrame117>
  );
}
