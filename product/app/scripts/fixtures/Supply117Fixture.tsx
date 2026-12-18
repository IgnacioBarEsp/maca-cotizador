import * as React from 'react';
import { View } from 'react-native';
import { open117 } from '../../src/quote/openEditor117';
import type { Binding117, Catalog117 } from '../../src/quote/openEditor117';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { read117 } from '../../src/quote/readEditor117';
import { update117 } from '../../src/quote/updateEditor117';
import { insertSupply117 } from '../../src/quote/pickSupply117';
import type { Choice117 } from '../../src/quote/pickSupply117';
import { SupplyPicker117 } from '../../src/ui/SupplyPicker117';
import { EditorScreen117 } from '../../src/ui/EditorScreen117';
import { AppLock } from '../../src/ui/sheet';

type Env117 = { night: boolean; scale: number; long: boolean };
type EpochRef117 = { current: number };

function readEnv117(): Env117 {
  const search = typeof window === 'undefined' ? '' : window.location.search;
  const params = new URLSearchParams(search);
  return {
    night: params.get('night') === '1',
    scale: params.get('scale') === '2' ? 2 : 1,
    long: params.get('long') === '1',
  };
}

function writeCounters117(picked: number, created: number): void {
  if (typeof document === 'undefined') return;
  document.body.dataset.picked = String(picked);
  document.body.dataset.created = String(created);
}

function supply117(
  id: string,
  name: string,
  packagePriceCents: number,
  recipeUnit: Supply117['recipeUnit'] = 'pieza',
  unitsPerPackage = 1,
  applyFactor: Supply117['applyFactor'] = true,
): Supply117 {
  return {
    id,
    name,
    kind: 'flor' as const,
    recipeUnit,
    active: true as const,
    applyFactor,
    packagePriceCents,
    unitsPerPackage,
    synonyms: [],
  };
}

function supplies117(long: boolean) {
  const supplies = new Map<string, Supply117>();
  supplies.set('s1', supply117('s1', 'Rosa roja', 200));
  supplies.set('s2', supply117('s2', 'Lirio', 300));
  if (long) {
    for (let i = 1; i <= 24; i += 1) {
      const id = `e${i}`;
      if (i === 24) {
        supplies.set(
          id,
          supply117(
            id,
            'Flor extra 24 tallo largo de temporada para arreglo especial',
            2400,
            'tallo',
            12,
          ),
        );
      } else if (i === 23) {
        supplies.set(id, supply117(id, `Flor extra ${i}`, 200, 'metro', 1, false));
      } else {
        supplies.set(id, supply117(id, `Flor extra ${i}`, 200));
      }
    }
  }
  return supplies;
}

function catalog117(session: string, long: boolean): Catalog117 {
  return {
    key: 'k',
    data: {
      workshop: 'w',
      sessionKey: session,
      dateLabel: 'Hoy',
      save: 'local',
      feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
      season: false,
      sales: [],
      supplies: supplies117(long),
      bouquets: [],
      factors: [{ id: 'p', label: 'Base', multiplier: '2.6', isBase: true }],
    },
  };
}

function openState117(ctx: Catalog117, session: string): Binding117 | null {
  return open117(
    ctx,
    { workshop: 'w', session, proposal: 'p', option: 'a', revision: 0 },
    {
      workshop: 'w',
      session,
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: null,
      priceCents: null,
    },
  );
}

function scopeKey117(scope: unknown): string {
  if (typeof scope !== 'object' || scope === null) return '';
  const record = scope as Record<string, unknown>;
  return [record.workshop, record.session, record.proposal, record.option, record.revision]
    .map((value) => String(value))
    .join('|');
}

function SupplySession117({
  env,
  session,
  epoch,
  epochRef,
}: {
  env: Env117;
  session: string;
  epoch: number;
  epochRef: EpochRef117;
}): React.ReactElement {
  const [ctx] = React.useState<Catalog117>(() => catalog117(session, env.long));
  const [state, setState] = React.useState<Binding117 | null>(() => openState117(ctx, session));
  const stateRef = React.useRef<Binding117 | null>(state);
  stateRef.current = state;

  const [pickerOpen, setPickerOpen] = React.useState(false);
  const pickerOpenRef = React.useRef(false);
  const openScopeRef = React.useRef<string | null>(null);
  const tokenRef = React.useRef(0);
  const rowSeqRef = React.useRef(0);
  const countsRef = React.useRef({ picked: 0, created: 0 });
  const aliveRef = React.useRef(true);

  React.useEffect(() => {
    aliveRef.current = true;
    countsRef.current = { picked: 0, created: 0 };
    writeCounters117(0, 0);
    return () => {
      aliveRef.current = false;
      pickerOpenRef.current = false;
      openScopeRef.current = null;
    };
  }, []);

  const isAlive = (): boolean => aliveRef.current && epochRef.current === epoch;

  const commit = (next: Binding117): void => {
    stateRef.current = next;
    setState(next);
  };

  const dismiss = (): void => {
    pickerOpenRef.current = false;
    openScopeRef.current = null;
    tokenRef.current += 1;
    setPickerOpen(false);
  };

  const bump = (which: 'picked' | 'created'): void => {
    const current = countsRef.current;
    const next =
      which === 'picked'
        ? { picked: current.picked + 1, created: current.created }
        : { picked: current.picked, created: current.created + 1 };
    countsRef.current = next;
    writeCounters117(next.picked, next.created);
  };

  const pick = (choice: Choice117, token: number): boolean => {
    if (!isAlive() || !pickerOpenRef.current || token !== tokenRef.current) return false;
    const current = stateRef.current;
    if (!current) return false;
    const openKey = openScopeRef.current;
    const currentKey = scopeKey117(current.pair.scope);
    if (openKey === null || openKey !== currentKey) return false;
    if (scopeKey117(choice.scope) !== openKey) return false;
    if (choice.catalogKey !== ctx.key) return false;
    rowSeqRef.current += 1;
    const next = insertSupply117(current, ctx, choice, `row-${rowSeqRef.current}`);
    if (!next) return false;
    dismiss();
    commit(next);
    bump('picked');
    return true;
  };

  const create = (token: number): void => {
    if (!isAlive() || !pickerOpenRef.current || token !== tokenRef.current) return;
    const current = stateRef.current;
    if (!current) return;
    const openKey = openScopeRef.current;
    if (openKey === null || scopeKey117(current.pair.scope) !== openKey) return;
    dismiss();
    bump('created');
  };

  const close = (token: number): void => {
    if (!isAlive() || !pickerOpenRef.current || token !== tokenRef.current) return;
    dismiss();
  };

  const draft = state
    ? read117(state, ctx, state.pair.scope, {
        job: '',
        clientName: null,
        channel: 'WhatsApp',
        channels: ['WhatsApp'],
      })
    : null;

  const token = tokenRef.current;

  return (
    <View style={{ flex: 1 }}>
      {draft ? (
        <EditorScreen117
          draft={draft}
          night={env.night}
          textScale={env.scale}
          onEvent={(e) => {
            if (!isAlive()) return;
            if (e.kind === 'addLine') {
              if (pickerOpenRef.current) return;
              const current = stateRef.current;
              if (!current) return;
              pickerOpenRef.current = true;
              openScopeRef.current = scopeKey117(current.pair.scope);
              tokenRef.current += 1;
              setPickerOpen(true);
              return;
            }
            const current = stateRef.current;
            if (!current) return;
            const next = update117(current, ctx, current.pair.scope, e);
            if (next) commit(next);
          }}
        />
      ) : null}
      {pickerOpen && state ? (
        <SupplyPicker117
          state={state}
          ctx={ctx}
          night={env.night}
          textScale={env.scale}
          onPick={(choice) => pick(choice, token)}
          onClose={() => close(token)}
          onCreate={() => create(token)}
        />
      ) : null}
    </View>
  );
}

export function Supply117Fixture({ Gate }: { Gate?: unknown }): React.ReactElement {
  void Gate;
  const [env] = React.useState<Env117>(readEnv117);
  const epochRef = React.useRef(0);
  const [epoch, setEpoch] = React.useState(0);
  const [locked, setLocked] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const onReset = (): void => {
      epochRef.current += 1;
      writeCounters117(0, 0);
      setEpoch(epochRef.current);
    };
    window.addEventListener('supply-reset', onReset);
    return () => {
      window.removeEventListener('supply-reset', onReset);
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLock = (): void => setLocked(true);
    const onUnlock = (): void => setLocked(false);
    window.addEventListener('supply-lock', onLock);
    window.addEventListener('supply-unlock', onUnlock);
    return () => {
      window.removeEventListener('supply-lock', onLock);
      window.removeEventListener('supply-unlock', onUnlock);
    };
  }, []);

  const session = epoch === 0 ? 's' : `s${epoch}`;

  return (
    <AppLock locked={locked}>
      <View style={{ flex: 1, backgroundColor: env.night ? '#11212c' : '#fffcf6' }}>
        <SupplySession117
          key={epoch}
          env={env}
          session={session}
          epoch={epoch}
          epochRef={epochRef}
        />
      </View>
    </AppLock>
  );
}
