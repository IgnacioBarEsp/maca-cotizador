import * as React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HomeCards117 } from './HomeCards117';
import { HomeFlower117 } from './HomeFlower117';
import { HomeGlyph117 } from './HomeGlyph117';
import type { HomeData117, HomeLook117, HomeOpen117 } from './quoteHome117';
import {
  catalog117,
  type Filter117,
} from '../../../shared/src/domain/bouquet-filter117';
import { normalizeName } from '../../../shared/src/domain/catalog';
import {
  bouquetMatchesSearch117,
  matchesCombinedSearch117,
} from '../quote/catalog117';
import { usePresentationView117 } from './usePresentationView117';

type CatalogBouquet117 = HomeData117['bouquets'][number];
type SizeForSplit117 = {
  id: string | null;
  label: string;
  recipe: unknown;
};

type EncodedSize117 = {
  modelId: string;
  sizeId: string | null;
  sizeLabel: string;
  cloneName: string;
};

function sizesForModel117(model: CatalogBouquet117): SizeForSplit117[] {
  const sizes = (model as unknown as { sizes?: SizeForSplit117[] }).sizes;
  if (Array.isArray(sizes) && sizes.length > 0) return sizes;
  const fallback = model as unknown as {
    sizeName?: string | null;
    recipe?: unknown;
  };
  return [
    {
      id: null,
      label: fallback.sizeName?.trim() || 'Normal',
      recipe: fallback.recipe,
    },
  ];
}

function collectStrings117(
  value: unknown,
  out: string[],
  seen = new WeakSet<object>(),
  depth = 0,
): void {
  if (depth > 8) return;
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (value === null || typeof value !== 'object') return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const entry of value) collectStrings117(entry, out, seen, depth + 1);
    return;
  }
  if (Object.prototype.toString.call(value) !== '[object Object]') return;
  for (const entry of Object.values(value as Record<string, unknown>)) {
    collectStrings117(entry, out, seen, depth + 1);
  }
}

function knownModelIdsInCards117(
  cards: readonly unknown[],
  knownIds: ReadonlySet<string>,
): Set<string> {
  const found = new Set<string>();
  const strings: string[] = [];
  collectStrings117(cards, strings);
  for (const text of strings) {
    if (knownIds.has(text)) found.add(text);
  }
  return found;
}

function findEncodedId117(
  card: unknown,
  encoded: ReadonlyMap<string, EncodedSize117>,
): string | null {
  const strings: string[] = [];
  collectStrings117(card, strings);
  for (const text of strings) {
    for (const encodedId of encoded.keys()) {
      if (text === encodedId || text.includes(encodedId)) return encodedId;
    }
  }
  for (const [encodedId, info] of encoded) {
    if (strings.some((text) => text === info.cloneName || text.includes(info.cloneName))) {
      return encodedId;
    }
  }
  return null;
}

function rewriteCardForSize117(
  value: unknown,
  encodedId: string,
  info: EncodedSize117,
  root = true,
  seen = new WeakSet<object>(),
): unknown {
  if (typeof value === 'string') {
    if (!value.includes(encodedId)) return value;
    return value.split(encodedId).join(info.modelId);
  }
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return value;
  if (Array.isArray(value)) {
    seen.add(value);
    return value.map((entry) =>
      rewriteCardForSize117(entry, encodedId, info, false, seen),
    );
  }
  if (Object.prototype.toString.call(value) !== '[object Object]') return value;
  seen.add(value);
  const source = value as Record<string, unknown>;
  const originalKey = source.key;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(source)) {
    out[key] = rewriteCardForSize117(entry, encodedId, info, false, seen);
  }
  if (
    typeof originalKey === 'string' &&
    (originalKey === encodedId || originalKey.includes(encodedId))
  ) {
    out.key = `${info.modelId}:${info.sizeId ?? 'base'}`;
  }
  if (Object.prototype.hasOwnProperty.call(out, 'sizeId')) {
    out.sizeId = info.sizeId;
  }
  if (
    out.kind === 'bouquet' ||
    out.kind === 'options' ||
    out.id === info.modelId ||
    root
  ) {
    out.sizeId = info.sizeId;
  }
  return out;
}

function rewriteSeparateCards117<TCard>(
  cards: readonly TCard[],
  encoded: ReadonlyMap<string, EncodedSize117>,
): TCard[] {
  return cards.map((card) => {
    const encodedId = findEncodedId117(card, encoded);
    if (!encodedId) return card;
    const info = encoded.get(encodedId);
    if (!info) return card;
    return rewriteCardForSize117(card, encodedId, info) as TCard;
  });
}

export function HomeCatalog117({
  look,
  data,
  onOpen,
  admin = false,
}: {
  look: HomeLook117;
  data: HomeData117;
  onOpen: HomeOpen117;
  admin?: boolean;
}) {
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState<Filter117>({ kind: 'all' });
  const [flowerOpen, setFlowerOpen] = React.useState(false);
  const [focused, setFocused] = React.useState<string | null>(null);
  const presentationView = usePresentationView117();
  const searchActive = normalizeName(search).length > 0;
  const nativeResult = searchActive
    ? catalog117(
        data.bouquets,
        data.supplies,
        data.factors,
        data.season,
        filter,
        search,
      )
    : null;
  const knownModelIds = new Set(data.bouquets.map((model) => model.id));
  const nativeMatchedIds =
    nativeResult !== null
      ? knownModelIdsInCards117(nativeResult.cards, knownModelIds)
      : new Set<string>();

  let result: ReturnType<typeof catalog117>;
  if (presentationView === 'separate') {
    const encoded = new Map<string, EncodedSize117>();
    const cloneModels: CatalogBouquet117[] = [];
    let sequence = 0;

    for (const model of data.bouquets) {
      if (!model.active) continue;
      const sizes = sizesForModel117(model);
      const combined = searchActive
        ? sizes.filter((size) =>
            matchesCombinedSearch117([model.name, size.label], search),
          )
        : sizes;
      const nativeMatch = searchActive && nativeMatchedIds.has(model.id);
      const chosen =
        combined.length > 0 ? combined : nativeMatch ? sizes : [];

      for (const size of chosen) {
        const sizeLabel = (size.label ?? '').trim() || 'Normal';
        const cloneId = `macaSize117_${String(sequence).padStart(6, '0')}`;
        sequence += 1;
        const cloneName = `${model.name} · ${sizeLabel}`;
        encoded.set(cloneId, {
          modelId: model.id,
          sizeId: size.id ?? null,
          sizeLabel,
          cloneName,
        });
        cloneModels.push({
          ...model,
          id: cloneId,
          name: cloneName,
          recipe: size.recipe,
          variants: [],
          sizes: [size],
          sizeName: sizeLabel,
        } as unknown as CatalogBouquet117);
      }
    }

    const separateResult = catalog117(
      cloneModels,
      data.supplies,
      data.factors,
      data.season,
      filter,
      '',
    );
    result = {
      ...separateResult,
      cards: rewriteSeparateCards117(separateResult.cards, encoded),
    };
  } else if (!searchActive) {
    result = catalog117(
      data.bouquets,
      data.supplies,
      data.factors,
      data.season,
      filter,
      search,
    );
  } else {
    const combinedModels = data.bouquets.filter((model) =>
      bouquetMatchesSearch117(model.name, sizesForModel117(model), search),
    );
    const unionIds = new Set<string>(nativeMatchedIds);
    for (const model of combinedModels) unionIds.add(model.id);

    if (combinedModels.length === 0 || unionIds.size === 0) {
      result = nativeResult!;
    } else {
      const selected =
        unionIds.size >= data.bouquets.length
          ? data.bouquets
          : data.bouquets.filter((model) => unionIds.has(model.id));
      result = catalog117(
        selected,
        data.supplies,
        data.factors,
        data.season,
        filter,
        '',
      );
    }
  }

  const appliedFilter = result.filter;
  const appliedKind = appliedFilter.kind;
  const appliedKey =
    appliedFilter.kind === 'flower' ? appliedFilter.key : null;
  const familyExists =
    filter.kind === 'flower'
      ? result.families.some((family) => family.key === filter.key)
      : true;

  React.useEffect(() => {
    const mismatch =
      appliedKind !== filter.kind ||
      (filter.kind === 'flower' &&
        appliedKind === 'flower' &&
        appliedKey !== filter.key);
    const staleFamily = filter.kind === 'flower' && !familyExists;
    const staleReview = filter.kind === 'review' && !result.hasReview;
    if (mismatch || staleFamily || staleReview) {
      setFilter({ kind: 'all' });
    }
  }, [appliedKey, appliedKind, familyExists, filter, result.hasReview]);

  const isWeb = Platform.OS === 'web';
  const scaleText = (value: number): number =>
    isWeb ? value * look.scale : value;
  const phone = look.width <= 670;
  const effectiveWidth = look.width / look.scale;
  const stackedHeader =
    look.width <= 850 || effectiveWidth < 912 || look.scale >= 1.5;

  const ink = look.night ? '#f2e6d2' : '#183551';
  const muted = look.night ? '#c1cfce' : '#516173';
  const gold = look.night ? '#efc17b' : '#895d22';
  const hairline = look.night ? '#556976' : '#dcd6c9';

  const serif = look.fonts ? 'Caslon400' : undefined;
  const sans = look.fonts ? 'Jakarta400' : undefined;
  const sansBold = look.fonts ? 'Jakarta600' : undefined;
  const allowFontScaling = !isWeb;

  const headingBase = look.width > 1059 ? 24.8 : 22.72;
  const headingSize = scaleText(headingBase);
  const headingLine = scaleText(headingBase * 1.22);

  const searchSize = scaleText(15.04);
  const searchLine = scaleText(15.04 * 1.5);

  const chipBase = look.width <= 350 ? 12.8 : phone ? 13.6 : 14.56;
  const chipSize = scaleText(chipBase);
  const chipLine = scaleText(chipBase * 1.35);

  const hasBouquets = data.bouquets.some((bouquet) => bouquet.active && bouquet.sizes.length > 0);
  const hasFamilies = result.families.length > 0;
  const selectedFamily =
    filter.kind === 'flower'
      ? result.families.find((family) => family.key === filter.key)
      : undefined;
  const flowerLabel = selectedFamily
    ? `${selectedFamily.name} ⌄`
    : 'Flores ⌄';
  const showHeart = look.width > 670;
  const filterGap = look.width <= 350 ? 2 : phone ? 5 : 18;

  const handleChooseFlower = (key: string | null): void => {
    if (key === null) {
      setFilter({ kind: 'all' });
    } else {
      setFilter({ kind: 'flower', key });
    }
    setFlowerOpen(false);
  };

  const handleCloseFlower = (): void => {
    setFlowerOpen(false);
  };

  const handleClear = (): void => {
    setFilter({ kind: 'all' });
    setSearch('');
  };

  const renderChip = (
    testID: string,
    label: string,
    active: boolean,
    onPress: () => void,
    heart: boolean,
  ): React.ReactElement => (
    <Pressable
      {...(isWeb ? { 'aria-pressed': active } : {})}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      testID={testID}
      onPress={onPress}
      onFocus={() => setFocused(testID)}
      onBlur={() =>
        setFocused((current) => (current === testID ? null : current))
      }
      style={({ pressed }) => [
        styles.chip,
        focused === testID
          ? { borderWidth: 2, borderColor: gold }
          : null,
        active
          ? { borderBottomWidth: 3, borderBottomColor: gold }
          : null,
        pressed ? styles.chipPressed : null,
      ]}
    >
      {heart ? (
        <HomeGlyph117
          icon="heart"
          color={active ? gold : muted}
          size={16}
          filled={active}
        />
      ) : null}
      <Text
        allowFontScaling={allowFontScaling}
        style={[
          styles.chipText,
          {
            color: active ? ink : look.night ? '#c9dfec' : '#204766',
            fontFamily: active ? sansBold : sans,
            fontSize: chipSize,
            lineHeight: chipLine,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.header,
          stackedHeader ? styles.headerStack : styles.headerRow,
          { marginTop: phone ? 16 : 28 },
        ]}
      >
        <Text
          accessibilityRole="header"
          testID="home-catalog-head"
          allowFontScaling={allowFontScaling}
          style={[
            styles.heading,
            {
              color: ink,
              fontFamily: serif,
              fontSize: headingSize,
              lineHeight: headingLine,
            },
          ]}
        >
          {admin ? 'Tus recetas' : 'Ramos del catálogo'}
        </Text>

        <View
          style={[
            styles.searchWrap,
            stackedHeader ? styles.searchFull : styles.searchHalf,
            {
              borderBottomColor: focused === 'search' ? gold : muted,
              borderBottomWidth: focused === 'search' ? 2 : 1,
              marginTop: stackedHeader ? (phone ? 4 : 8) : 0,
            },
          ]}
        >
          <HomeGlyph117 icon="search" color={muted} size={22} />
          <TextInput
            accessibilityLabel="Buscar por nombre o flor"
            placeholder={effectiveWidth < 220 ? 'Buscar' : 'Buscar por nombre o flor'}
            placeholderTextColor={muted}
            selectionColor={gold}
            testID="home-search"
            value={search}
            onChangeText={setSearch}
            onFocus={() => setFocused('search')}
            onBlur={() =>
              setFocused((current) =>
                current === 'search' ? null : current,
              )
            }
            allowFontScaling={allowFontScaling}
            style={[
              styles.searchInput,
              {
                color: ink,
                fontFamily: sans,
                fontSize: searchSize,
                lineHeight: searchLine,
              },
            ]}
          />
        </View>
      </View>

      {hasBouquets ? (
        <View
          testID="home-filters"
          style={[
            styles.filters,
            {
              borderBottomColor: hairline,
              gap: filterGap,
              justifyContent: phone ? 'space-between' : 'flex-start',
              marginTop: phone ? 2 : 8,
              marginBottom: phone ? 16 : 20,
            },
          ]}
        >
          {renderChip(
            'home-all',
            'Todos',
            filter.kind === 'all',
            () => setFilter({ kind: 'all' }),
            false,
          )}
          {renderChip(
            'home-favorites',
            'Favoritos',
            filter.kind === 'favorites',
            () => setFilter({ kind: 'favorites' }),
            showHeart,
          )}
          {hasFamilies
            ? renderChip(
                'home-flowers',
                flowerLabel,
                filter.kind === 'flower',
                () => setFlowerOpen(true),
                false,
              )
            : null}
          {result.hasReview
            ? renderChip(
                'home-review',
                'Por revisar',
                filter.kind === 'review',
                () => setFilter({ kind: 'review' }),
                false,
              )
            : null}
        </View>
      ) : null}

      <HomeCards117
        look={look}
        data={data}
        cards={result.cards}
        onOpen={onOpen}
        onClear={handleClear}
      />

      {flowerOpen ? (
        <HomeFlower117
          look={look}
          families={result.families}
          selected={filter.kind === 'flower' ? filter.key : null}
          onChoose={handleChooseFlower}
          onClose={handleCloseFlower}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  header: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  heading: {
    flexShrink: 1,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 3,
  },
  searchHalf: {
    width: '48%',
  },
  searchFull: {
    width: '100%',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    padding: 0,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  chip: {
    minHeight: 48,
    minWidth: 48,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    flexShrink: 1,
    textAlign: 'center',
  },
  chipPressed: {
    opacity: 0.7,
  },
});
