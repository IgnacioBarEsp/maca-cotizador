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
import { bouquetMatchesSearch117 } from '../quote/catalog117';
import { usePresentationView117 } from './usePresentationView117';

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
  const separate = presentationView === 'separate';
  const nativeResult =
    !separate && searchActive
      ? catalog117(
          data.bouquets,
          data.supplies,
          data.factors,
          data.season,
          filter,
          search,
        )
      : null;
  const nativeMatchedIds =
    nativeResult !== null
      ? new Set(nativeResult.cards.map((card) => card.id))
      : new Set<string>();

  let result: ReturnType<typeof catalog117>;
  if (separate) {
    result = catalog117(
      data.bouquets,
      data.supplies,
      data.factors,
      data.season,
      filter,
      search,
      { view: 'separate' },
    );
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
      bouquetMatchesSearch117(model.name, model.sizes, search),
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
