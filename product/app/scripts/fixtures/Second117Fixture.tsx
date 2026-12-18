import * as React from 'react';
import { View } from 'react-native'; import { useSecondFocus117 } from '../../src/ui/useSecondFocus117';
import { open117 } from '../../src/quote/openEditor117';
import type { Binding117, Catalog117 } from '../../src/quote/openEditor117';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { read117 } from '../../src/quote/readEditor117';
import { update117, undo117 } from '../../src/quote/updateEditor117';
import { addSecond117 } from '../../src/quote/secondBouquet117';
import type { BouquetChoice117 } from '../../src/quote/secondBouquet117';
import { SecondPicker117 } from '../../src/ui/SupplyPicker117';
import { EditorScreen117 } from '../../src/ui/EditorScreen117';
import { EditorUndo117 } from '../../src/ui/EditorUndo117';
import { AppLock } from '../../src/ui/sheet';

type Env117 = {
  night: boolean;
  scale: number;
  long: boolean;
  empty: boolean;
  budget: boolean;
  reject: boolean;
};

type Scope117 = Binding117['pair']['scope'];
type Bouquet117 = Catalog117['data']['bouquets'][number];
type Size117 = Bouquet117['sizes'][number];
type Undo117 = { id: number; key: string; expectedScope: Scope117 };

function readEnv117(): Env117 {
  const search = typeof window === 'undefined' ? '' : window.location.search;
  const params = new URLSearchParams(search);
  return {
    night: params.get('night') === '1',
    scale: params.get('scale') === '2' ? 2 : 1,
    long: params.get('long') === '1',
    empty: params.get('empty') === '1',
    budget: params.get('budget') === '1',
    reject: params.get('reject') === '1',
  };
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

function supplies117(long: boolean): Map<string, Supply117> {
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

function size117(
  materialId: string,
  qty: string,
  id: string | null = null,
  label = 'Normal',
): Size117 {
  return {
    id,
    label,
    multiplier: '1',
    source: 'explicit',
    recipe: [{ materialId, measure: 'unidad', qty, alternatives: [] }],
  };
}

function bouquet117(
  modelId: string,
  name: string,
  active: boolean,
  sizes: Size117[],
): Bouquet117 {
  return { id: modelId, name, active, sizes };
}

function aurora117(): Bouquet117 {
  return bouquet117('a1', 'Aurora', true, [size117('s1', '2')]);
}

function brisa117(): Bouquet117 {
  return bouquet117('b1', 'Brisa', true, [size117('s2', '1')]);
}

function unavailable117(): Bouquet117 {
  return bouquet117('u1', 'No disponible', true, [
    size117('s1', '1'),
    size117('missing-grande', '1', 'g', 'Grande'),
  ]);
}

function inactive117(): Bouquet117 {
  return bouquet117('i1', 'Inactivo', false, [size117('s1', '1')]);
}

function extras117(): Bouquet117[] {
  const models: Bouquet117[] = [];
  for (let i = 1; i <= 24; i += 1) {
    const modelId = `e${i}`;
    const name =
      i === 24
        ? 'Ramo extra 24 con flores de temporada y follaje premium para una ocasión muy especial e inolvidable'
        : `Ramo extra ${i}`;
    models.push(bouquet117(modelId, name, true, [size117(modelId, '1')]));
  }
  return models;
}

function factors117(): Catalog117['data']['factors'] {
  const minimum = {
    id: 'm',
    label: 'Mínimo',
    multiplier: '1.75',
    isBase: false,
  };
  return [
    { id: 'p', label: 'Base', multiplier: '2.6', isBase: true },
    minimum,
  ];
}

function catalog117(session: string, env: Env117): Catalog117 {
  const photos = new Map<string, string>([
    ['a1', 'https://invalid.example.test/never.png'],
  ]);
  const bouquets: Bouquet117[] = env.empty
    ? [unavailable117(), inactive117()]
    : [
        aurora117(),
        brisa117(),
        ...(env.long ? extras117() : []),
        unavailable117(),
        inactive117(),
      ];
  const factors = factors117();
  const data: Catalog117['data'] = {
    workshop: 'w',
    sessionKey: session,
    dateLabel: 'Hoy',
    save: 'local',
    feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
    season: false,
    sales: [],
    supplies: supplies117(env.long),
    bouquets,
    factors,
    photos,
  };
  const catalog = { key: 'k', data };
  return catalog;
}

function openState117(
  ctx: Catalog117,
  session: string,
  budget: boolean,
): Binding117 | null {
  return open117(
    ctx,
    { workshop: 'w', session, proposal: 'p', option: 'a', revision: 0 },
    {
      workshop: 'w',
      session,
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: budget ? 900 : null,
      priceCents: null,
    },
  );
}

function scopeKey117(scope: Scope117): string {
  const record = scope as unknown as Record<string, unknown>;
  return [
    record.workshop,
    record.session,
    record.proposal,
    record.option,
    record.revision,
  ]
    .map((value) => String(value))
    .join('|');
}

function SecondSession117({
  env,
  session,
  epoch,
  epochRef,
  locked,
}: {
  env: Env117;
  session: string;
  epoch: number;
  epochRef: { current: number };
  locked: boolean;
}): React.ReactElement {
  const [ctx] = React.useState<Catalog117>(() => catalog117(session, env));
  const [state, setState] = React.useState<Binding117 | null>(() =>
    openState117(ctx, session, env.budget),
  );
  const stateRef = React.useRef<Binding117 | null>(state);
  stateRef.current = state;

  const [pickerOpen, setPickerOpen] = React.useState(false);
  const pickerOpenRef = React.useRef(false);
  const openScopeRef = React.useRef<string | null>(null);
  const tokenRef = React.useRef(0);
  const seqRef = React.useRef(0);

  const [undo, setUndo] = React.useState<Undo117 | null>(null);
  const undoRef = React.useRef<Undo117 | null>(null);
  const undoSeqRef = React.useRef(0);

  const aliveRef = React.useRef(true);

  React.useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      pickerOpenRef.current = false;
      openScopeRef.current = null;
      undoRef.current = null;
    };
  }, []);

  const isAlive = (): boolean => aliveRef.current && epochRef.current === epoch;

  const commit = (next: Binding117): void => {
    stateRef.current = next;
    setState(next);
  };

  const setUndoBoth = (next: Undo117 | null): void => {
    undoRef.current = next;
    setUndo(next);
  };

  const dismiss = (): void => {
    pickerOpenRef.current = false;
    openScopeRef.current = null;
    tokenRef.current += 1;
    setPickerOpen(false);
  };

  const openPicker = (current: Binding117): void => {
    pickerOpenRef.current = true;
    openScopeRef.current = scopeKey117(current.pair.scope);
    tokenRef.current += 1;
    setPickerOpen(true);
  };

  const pick = (choice: BouquetChoice117, token: number): boolean => {
    if (env.reject && choice.modelId !== null) return false;
    if (!isAlive() || !pickerOpenRef.current || token !== tokenRef.current) {
      return false;
    }
    const current = stateRef.current;
    if (!current) return false;
    const openKey = openScopeRef.current;
    if (openKey === null || openKey !== scopeKey117(current.pair.scope)) {
      return false;
    }
    seqRef.current += 1;
    const next = addSecond117(current, ctx, choice, `second-${seqRef.current}`);
    if (!next) return false;
    dismiss();
    setUndoBoth(null);
    commit(next);
    return true;
  };

  const close = (token: number): void => {
    if (!isAlive() || !pickerOpenRef.current || token !== tokenRef.current) return;
    dismiss();
  };

  const expireUndo = (id: number): void => {
    if (!isAlive()) return;
    const current = undoRef.current;
    if (!current || current.id !== id) return;
    setUndoBoth(null);
  };

  const performUndo = (id: number): void => {
    if (!isAlive()) return;
    const currentUndo = undoRef.current;
    if (!currentUndo || currentUndo.id !== id) return;
    const current = stateRef.current;
    if (!current) {
      setUndoBoth(null);
      return;
    }
    const next = undo117(current, ctx, currentUndo.expectedScope);
    setUndoBoth(null);
    if (next) commit(next);
  };

  const draft = state
    ? read117(state, ctx, state.pair.scope, {
        job: '',
        clientName: null,
        channel: 'WhatsApp',
        channels: ['WhatsApp'],
      })
    : null;
  useSecondFocus117(draft, undo !== null, locked);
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
            if (e.kind === 'compare') {
              if (pickerOpenRef.current) return;
              const current = stateRef.current;
              if (!current) return;
              openPicker(current);
              return;
            }
            const current = stateRef.current;
            if (!current) return;
            const next = update117(current, ctx, current.pair.scope, e);
            if (!next) return;
            if (e.kind === 'removeOpt') {
              commit(next);
              undoSeqRef.current += 1;
              const rec: Undo117 = {
                id: undoSeqRef.current,
                key: `${session}:${undoSeqRef.current}:${scopeKey117(next.pair.scope)}`,
                expectedScope: next.pair.scope,
              };
              setUndoBoth(rec);
            } else {
              setUndoBoth(null);
              commit(next);
            }
          }}
        />
      ) : null}
      {pickerOpen && state ? (
        <SecondPicker117
          state={state}
          ctx={ctx}
          night={env.night}
          textScale={env.scale}
          onPick={(choice) => pick(choice, token)}
          onClose={() => close(token)}
        />
      ) : null}
      {undo && !locked ? (
        <EditorUndo117
          key={undo.key}
          night={env.night}
          textScale={env.scale}
          label="Opción retirada"
          onUndo={() => performUndo(undo.id)}
          onExpire={() => expireUndo(undo.id)}
        />
      ) : null}
    </View>
  );
}

export function Second117Fixture({
  Gate,
}: {
  Gate?: unknown;
}): React.ReactElement {
  void Gate;
  const [env] = React.useState<Env117>(readEnv117);
  const epochRef = React.useRef(0);
  const [epoch, setEpoch] = React.useState(0);
  const [locked, setLocked] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const onReset = (): void => {
      epochRef.current += 1;
      setEpoch(epochRef.current);
    };
    window.addEventListener('second-reset', onReset);
    return () => {
      window.removeEventListener('second-reset', onReset);
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLock = (): void => setLocked(true);
    const onUnlock = (): void => setLocked(false);
    window.addEventListener('second-lock', onLock);
    window.addEventListener('second-unlock', onUnlock);
    return () => {
      window.removeEventListener('second-lock', onLock);
      window.removeEventListener('second-unlock', onUnlock);
    };
  }, []);

  const session = epoch === 0 ? 's' : `s${epoch}`;

  return (
    <AppLock locked={locked}>
      <View
        style={{
          flex: 1,
          backgroundColor: env.night ? '#11212c' : '#fffcf6',
        }}
      >
        <SecondSession117
          key={epoch}
          env={env}
          session={session}
          epoch={epoch}
          epochRef={epochRef}
          locked={locked}
        />
      </View>
    </AppLock>
  );
}
