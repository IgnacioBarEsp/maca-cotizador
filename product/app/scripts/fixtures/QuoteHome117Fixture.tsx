import * as React from 'react';
import { QuoteHome117 } from '../../src/ui/QuoteHomeScreen117';
import { WorkshopFrame117 } from '../../src/ui/WorkshopFrame117';
import type {
  HomeAction117,
  HomeData117,
  HomeFeed117,
  HomeOpen117,
  HomeRow117,
  Save117,
} from '../../src/ui/quoteHome117';
import type { Bouquet117, Supply117 } from '../../../shared/src/domain/bouquet-size117';

const DATE_LABEL_117 = 'Jueves, 17 de diciembre';
const PHOTO_URI_117 = 'https://example.invalid/test.png';
const SESSION_A_117 = 'session-a';
const SESSION_B_117 = 'session-b';

type FixtureState117 = 'empty' | 'stock' | 'filled' | 'broken' | 'feed' | 'inactive';

interface FixtureConfig117 {
  scale: 1 | 2;
  night: boolean;
  media: boolean;
  state: FixtureState117;
  save: Save117;
}

function stateFrom117(raw: string | null): FixtureState117 {
  switch (raw) {
    case 'stock':
    case 'filled':
    case 'broken':
    case 'feed':
    case 'inactive':
      return raw;
    default:
      return 'empty';
  }
}

function readConfig117(): FixtureConfig117 {
  const search = typeof window === 'undefined' ? '' : window.location.search;
  const params = new URLSearchParams(search);
  const save: Save117 =
    params.get('offline') === '1'
      ? 'offline'
      : params.get('synced') === '1'
        ? 'synced'
        : 'local';
  return {
    scale: params.get('scale') === '2' ? 2 : 1,
    night: params.get('night') === '1',
    media: params.get('media') === '1',
    state: stateFrom117(params.get('state')),
    save,
  };
}

function createSupply117(input: {
  id: string;
  name: string;
  priceCents: number;
  family?: string;
  pending?: boolean;
}): Supply117 {
  return {
    id: input.id,
    name: input.name,
    kind: 'flor',
    synonyms: [],
    recipeUnit: 'unidad',
    packagePriceCents: input.priceCents,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    ...(input.family !== undefined ? { family: input.family } : {}),
    ...(input.pending === true ? { pending: true } : {}),
  };
}

function createSupplies117(pendingS1: boolean): Map<string, Supply117> {
  const s1 = createSupply117({
    id: 's1',
    name: 'Rosa roja',
    priceCents: 200,
    family: 'Rosa',
    pending: pendingS1,
  });
  const s2 = createSupply117({
    id: 's2',
    name: 'Lirio',
    priceCents: 300,
  });
  return new Map<string, Supply117>([
    ['s1', s1],
    ['s2', s2],
  ]);
}

function createBouquet117Aurora(): Bouquet117 {
  return {
    id: 'b1',
    name: 'Aurora',
    favorite: true,
    active: true,
    sizes: [
      {
        id: null,
        label: 'Normal',
        recipe: [
          {
            materialId: 's1',
            measure: 'unidad',
            qty: '2',
            alternatives: [],
          },
        ],
        multiplier: '1',
      },
      {
        id: 'g',
        label: 'Grande',
        recipe: [
          {
            materialId: 's1',
            measure: 'unidad',
            qty: '3',
            alternatives: [],
          },
          {
            materialId: 's2',
            measure: 'unidad',
            qty: '2',
            alternatives: [],
          },
        ],
        multiplier: '1',
      },
    ],
  };
}

function createBouquet117Brisa(): Bouquet117 {
  return {
    id: 'b2',
    name: 'Brisa',
    active: true,
    sizes: [
      {
        id: null,
        label: 'Normal',
        recipe: [
          {
            materialId: 's2',
            measure: 'unidad',
            qty: '1',
            alternatives: [],
          },
        ],
        multiplier: '1',
      },
    ],
  };
}

function createBouquets117(): Bouquet117[] {
  return [createBouquet117Aurora(), createBouquet117Brisa()];
}

function createRows117(idPrefix: string, titlePrefix: string, count: number): HomeRow117[] {
  const rows: HomeRow117[] = [];
  for (let index = 1; index <= count; index += 1) {
    rows.push({
      id: `${idPrefix}${index}`,
      title: `${titlePrefix} ${index}`,
      detail: 'Ejemplo',
      badge: 'Listo',
    });
  }
  return rows;
}

function createEmptyFeed117(): HomeFeed117 {
  return {
    today: [],
    drafts: [],
    waiting: [],
    review: [],
    pending: 0,
  };
}

function createFullFeed117(): HomeFeed117 {
  return {
    today: createRows117('today', 'Pedido', 4),
    drafts: createRows117('draft', 'Borrador', 3),
    waiting: createRows117('waiting', 'Espera', 3),
    review: createRows117('review', 'Envio', 1),
    pending: 2,
  };
}

function createPhotos117(): ReadonlyMap<string, string> {
  return new Map<string, string>([['b2', PHOTO_URI_117]]);
}

function createFactors117(): HomeData117['factors'] {
  return [
    {
      id: 'normal',
      label: 'Normal',
      multiplier: '2',
      isBase: true,
      isPromo: false,
    },
  ];
}

export function createHomeData117(args: {
  sessionKey: string;
  dateLabel: string;
  save: Save117;
  state: FixtureState117;
}): HomeData117 {
  const hasSupplies = args.state !== 'empty';
  const hasBouquets =
    args.state === 'filled' || args.state === 'broken' || args.state === 'feed' || args.state === 'inactive';
  return {
    sessionKey: args.sessionKey,
    dateLabel: args.dateLabel,
    save: args.save,
    feed: args.state === 'feed' ? createFullFeed117() : args.state === 'broken' ? { ...createEmptyFeed117(), pending: 1 } : createEmptyFeed117(),
    bouquets: args.state === 'inactive'
      ? [{ ...createBouquet117Brisa(), active: false }]
      : hasBouquets ? createBouquets117() : [],
    supplies: args.state === 'inactive'
      ? (() => {
          const supplies = createSupplies117(true);
          const s2 = supplies.get('s2');
          if (s2) supplies.set('s2', { ...s2, active: false });
          return supplies;
        })()
      : hasSupplies
        ? createSupplies117(args.state === 'broken' || args.state === 'feed')
        : new Map<string, Supply117>(),
    factors: createFactors117(),
    season: false,
    ...(hasBouquets ? { optionIds: new Set(['b1','b2']), photos: createPhotos117() } : {}),
  };
}

function readActionLog117(): HomeAction117[] {
  if (typeof document === 'undefined') return [];
  const raw = document.body.dataset['actions'];
  if (raw === undefined || raw.length === 0) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as HomeAction117[];
    return [];
  } catch {
    return [];
  }
}

function appendAction117(action: HomeAction117): void {
  if (typeof document === 'undefined') return;
  const nextActions = [...readActionLog117(), action];
  document.body.dataset['actions'] = JSON.stringify(nextActions);
}

function clearActionLog117(): void {
  if (typeof document !== 'undefined') {
    document.body.dataset['actions'] = '[]';
  }
}

function readSessionKey117(event: Event): string | null {
  const detail = (event as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.length > 0) return detail;
  if (detail !== null && typeof detail === 'object') {
    const record = detail as { sessionKey?: unknown; key?: unknown };
    if (typeof record.sessionKey === 'string' && record.sessionKey.length > 0) {
      return record.sessionKey;
    }
    if (typeof record.key === 'string' && record.key.length > 0) {
      return record.key;
    }
  }
  return null;
}

const FRAME_OPEN_117 = () => undefined;

export function QuoteHome117Fixture({ Gate: _Gate }: { Gate: unknown }): React.ReactElement {
  void _Gate;

  const [config] = React.useState<FixtureConfig117>(() => readConfig117());
  const [data, setData] = React.useState<HomeData117>(() =>
    createHomeData117({
      sessionKey: SESSION_A_117,
      dateLabel: DATE_LABEL_117,
      save: config.save,
      state: config.state,
    }),
  );

  React.useEffect(() => {
    clearActionLog117();
  }, []);

  const handleOpen = React.useCallback<HomeOpen117>(
    (action) => {
      appendAction117(action);
      if (action.kind === 'favorite') {
        const favoriteId = action.id;
        setData((previous) => ({
          ...previous,
          bouquets: previous.bouquets.map((bouquet) =>
            bouquet.id === favoriteId
              ? { ...bouquet, favorite: !bouquet.favorite }
              : bouquet,
          ),
        }));
      }
    },
    [],
  );

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleLabSession = (event: Event): void => {
      const requestedKey = readSessionKey117(event);
      setData((previous) => {
        const nextKey =
          requestedKey !== null && requestedKey !== previous.sessionKey
            ? requestedKey
            : previous.sessionKey === SESSION_B_117
              ? SESSION_A_117
              : SESSION_B_117;
        return {
          ...previous,
          sessionKey: nextKey,
          bouquets: [createBouquet117Brisa()],
          optionIds: new Set<string>(),
          feed: createEmptyFeed117(),
          supplies: createSupplies117(false),
          photos: createPhotos117(),
        };
      });
      clearActionLog117();
    };
    window.addEventListener('lab-session', handleLabSession);
    return () => {
      window.removeEventListener('lab-session', handleLabSession);
    };
  }, []);

  const flowerProp: { flower?: { uri: string } } = config.media
    ? { flower: { uri: '/flower.svg' } }
    : {};

  return (
    <WorkshopFrame117
      current="home"
      night={config.night}
      textScale={config.scale}
      reducedMotion={true}
      accountName={null}
      alerts={0}
      late={0}
      onOpen={FRAME_OPEN_117}
    >
      <QuoteHome117
        night={config.night}
        textScale={config.scale}
        data={data}
        onOpen={handleOpen}
        {...flowerProp}
      />
    </WorkshopFrame117>
  );
}
