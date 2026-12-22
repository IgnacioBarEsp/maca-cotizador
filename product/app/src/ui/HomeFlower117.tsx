import * as React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import { Modal, KeyboardRoom } from './sheet';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { HomeGlyph117 } from './HomeGlyph117';
import type { HomeLook117 } from './quoteHome117';

export type HomeFlower117Props = {
  readonly look: HomeLook117;
  readonly families: readonly {
    readonly key: string;
    readonly name: string;
    readonly count: number;
  }[];
  readonly selected: string | null;
  readonly onChoose: (key: string | null) => void;
  readonly onClose: () => void;
  /** F2 filter sheet: multiple flower selection and price ordering. */
  readonly multiple?: boolean;
  readonly selectedKeys?: readonly string[];
  readonly onToggle?: (key: string) => void;
  readonly title?: string;
  readonly order?: number;
  readonly onOrder?: (order: number) => void;
  readonly onDone?: () => void;
};

type FocusState117 = {
  readonly pressed: boolean;
  readonly focused?: boolean;
};

function familyDetail117(family: { readonly key: string; readonly count: number }): string {
  const base = family.count === 1 ? '1 ramo' : `${family.count} ramos`;
  return family.key === '*mix'
    ? `${base} · Dos o más tipos de flor en el mismo tamaño`
    : base;
}

export function HomeFlower117({
  look,
  families,
  selected,
  onChoose,
  onClose,
  multiple = false,
  selectedKeys = [],
  onToggle,
  title,
  order = 0,
  onOrder,
  onDone,
}: HomeFlower117Props): React.ReactElement {
  const [query, setQuery] = React.useState<string>('');
  const closeRef = React.useRef<View>(null);
  const isMobile = look.width <= 670;
  const isWide = look.width > 850;
  const textScale = Platform.OS === 'web' ? look.scale : 1;
  const allowFontScaling = Platform.OS !== 'web';
  const scaled = (value: number): number => value * textScale;
  React.useEffect(() => {
    if (Platform.OS !== 'web') return;
    const trigger =
      (globalThis as unknown as {
        document?: { activeElement?: { focus?: () => void } | null };
      }).document?.activeElement ?? null;
    const frame = requestAnimationFrame(() => {
      const node = closeRef.current as unknown as { focus?: () => void } | null;
      node?.focus?.();
    });
    return () => {
      cancelAnimationFrame(frame);
      trigger?.focus?.();
    };
  }, []);
  const normalizedQuery = normalizeName(query);
  const visibleFamilies =
    normalizedQuery.length === 0
      ? families
      : families.filter((family) => normalizeName(family.name).includes(normalizedQuery));
  const night = look.night;
  const colors = {
    ink: night ? '#f2e6d2' : '#183551',
    muted: night ? '#c1cfce' : '#516173',
    gold: night ? '#efc17b' : '#895d22',
    blue: night ? '#c9dfec' : '#204766',
    hairline: night ? '#556976' : '#dcd6c9',
    panel: night ? '#1c2c38' : '#fffcf6',
    selected: night ? 'rgba(239, 193, 123, 0.14)' : 'rgba(137, 93, 34, 0.09)',
    inputBorder: night ? '#90a2aa' : '#75828d',
    inputBg: night ? '#1c2c38' : 'rgba(255, 254, 250, 0.61)',
  };

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <KeyboardRoom style={[styles.root, isMobile && styles.rootMobile]}>
        {Platform.OS === 'web' ? (
          <View
            accessible={false}
            focusable={false}
            onPointerDown={onClose}
            testID="flower-backdrop"
            style={[
              StyleSheet.absoluteFill,
              styles.backdrop,
              {
                backgroundColor: '#102e4659',
                backdropFilter: 'blur(3px)',
              } as unknown as ViewStyle,
            ]}
          />
        ) : (
          <Pressable
            accessible={false}
            focusable={false}
            onPress={onClose}
            testID="flower-backdrop"
            style={[StyleSheet.absoluteFill, styles.backdrop]}
          />
        )}
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            isMobile ? styles.sheetMobile : styles.sheetDesktop,
            { backgroundColor: colors.panel },
            Platform.OS === 'web'
              ? ({ boxShadow: '0 10px 24px rgba(0, 0, 0, 0.28)' } as unknown as ViewStyle)
              : {
                  shadowColor: '#000000',
                  shadowOpacity: 0.28,
                  shadowRadius: 24,
                  shadowOffset: { width: 0, height: 10 },
                  elevation: 16,
                },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.hairline }]}>
            <Text
              accessibilityRole="header"
              allowFontScaling={allowFontScaling}
              style={[
                styles.heading,
                look.fonts ? styles.fontCaslon : undefined,
                { color: colors.ink, fontSize: scaled(22.72), lineHeight: scaled(27.7) },
              ]}
            >
              {title ?? 'Por flor'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              ref={closeRef}
              testID="flower-close"
              onPress={onClose}
              style={({ pressed, focused }: FocusState117) => [
                styles.closeButton,
                pressed && styles.pressed,
                focused === true && { borderColor: colors.gold },
              ]}
            >
              <HomeGlyph117 icon="x" color={colors.ink} size={20} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <Text
              allowFontScaling={allowFontScaling}
              style={[
                styles.searchLabel,
                look.fonts ? styles.fontJakarta600 : undefined,
                {
                  color: colors.ink,
                  fontSize: scaled(14.72),
                  lineHeight: scaled(22),
                },
              ]}
            >
              Buscar flor
            </Text>
            <TextInput
              accessibilityLabel="Buscar flor"
              testID="flower-search"
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              allowFontScaling={allowFontScaling}
              selectionColor={colors.gold}
              underlineColorAndroid="transparent"
              style={[
                styles.searchInput,
                look.fonts ? styles.fontJakarta400 : undefined,
                {
                  color: colors.ink,
                  backgroundColor: colors.inputBg,
                  borderColor: colors.inputBorder,
                  fontSize: scaled(16),
                  lineHeight: scaled(24),
                },
              ]}
            />
          </View>

          {onOrder ? (
            <View style={styles.orderRow} accessibilityRole="radiogroup" accessibilityLabel="Ordenar por">
              {['Recomendado', 'Precio: menor a mayor', 'Precio: mayor a menor'].map((label, index) => {
                const active = order === index;
                return (
                  <Pressable
                    key={label}
                    testID={`flower-order-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    {...(Platform.OS === 'web' ? { 'aria-pressed': active } : { accessibilityState: { selected: active } })}
                    onPress={() => onOrder(index)}
                    style={[styles.orderButton, active ? { borderBottomColor: colors.gold, borderBottomWidth: 2 } : null]}
                  >
                    <Text allowFontScaling={allowFontScaling} style={[styles.orderText, look.fonts ? (active ? styles.fontJakarta600 : styles.fontJakarta400) : undefined, { color: active ? colors.ink : colors.muted, fontSize: scaled(13.6), lineHeight: scaled(20) }]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {visibleFamilies.map((family, index) => {
              const isSelected = multiple ? selectedKeys.includes(family.key) : selected === family.key;
              return (
                <Pressable
                  key={family.key}
                  testID={`flower-option-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={family.name}
                  {...(Platform.OS === 'web' ? { 'aria-pressed': isSelected } : { accessibilityState: { selected: isSelected } })}
                  onPress={() => (multiple && onToggle ? onToggle(family.key) : onChoose(family.key))}
                  style={({ pressed, focused }: FocusState117) => [
                    styles.option,
                    index > 0 && { borderTopWidth: 1, borderTopColor: colors.hairline },
                    isWide && { gap: 15 },
                    isSelected && { backgroundColor: colors.selected },
                    pressed && styles.pressed,
                    focused === true &&
                      Platform.OS === 'web' &&
                      ({
                        outlineColor: colors.gold,
                        outlineStyle: 'solid',
                        outlineWidth: 2,
                      } as unknown as ViewStyle),
                  ]}
                >
                  <View style={styles.optionIcon}>
                    <HomeGlyph117
                      icon={isSelected ? 'check' : 'flower'}
                      color={colors.blue}
                      size={24}
                    />
                  </View>
                  <View style={styles.optionCopy}>
                    <Text
                      allowFontScaling={allowFontScaling}
                      style={[
                        styles.optionLabel,
                        look.fonts ? styles.fontCaslon : undefined,
                        {
                          color: colors.ink,
                          fontSize: scaled(isWide ? 21.6 : 19.2),
                          lineHeight: scaled(isWide ? 26.35 : 23.4),
                        },
                      ]}
                    >
                      {family.name}
                    </Text>
                    <Text
                      allowFontScaling={allowFontScaling}
                      style={[
                        styles.optionDetail,
                        look.fonts ? styles.fontJakarta400 : undefined,
                        {
                          color: colors.muted,
                          fontSize: scaled(isWide ? 14.72 : 13.68),
                          lineHeight: scaled(isWide ? 21.78 : 20.25),
                        },
                      ]}
                    >
                      {familyDetail117(family)}
                    </Text>
                  </View>
                  <HomeGlyph117 icon="next" color={colors.muted} size={19} />
                </Pressable>
              );
            })}

            {visibleFamilies.length === 0 ? (
              <Text
                accessibilityLiveRegion="polite"
                accessibilityRole="alert"
                allowFontScaling={allowFontScaling}
                style={[
                  styles.noResults,
                  look.fonts ? styles.fontJakarta400 : undefined,
                  {
                    color: colors.muted,
                    fontSize: scaled(15),
                    lineHeight: scaled(22),
                  },
                ]}
              >
                No hay ramos con esa flor.
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={multiple ? 'Ver ramos' : 'Ver todos los ramos'}
              testID="flower-all"
              onPress={() => (multiple && onDone ? onDone() : onChoose(null))}
              style={({ pressed, focused }: FocusState117) => [
                styles.allButton,
                pressed && styles.pressed,
                focused === true &&
                  Platform.OS === 'web' &&
                  ({
                    outlineColor: colors.gold,
                    outlineStyle: 'solid',
                    outlineWidth: 2,
                  } as unknown as ViewStyle),
              ]}
            >
              <Text
                allowFontScaling={allowFontScaling}
                style={[
                  styles.actionText,
                  look.fonts ? styles.fontJakarta600 : undefined,
                  {
                    color: colors.blue,
                    fontSize: scaled(14.72),
                    lineHeight: scaled(22),
                  },
                ]}
              >
                {multiple ? 'Ver ramos' : 'Ver todos los ramos'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardRoom>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  rootMobile: {
    justifyContent: 'flex-end',
    alignItems: 'stretch',
    padding: 0,
  },
  backdrop: {
    backgroundColor: 'rgba(9, 16, 24, 0.56)',
  },
  sheet: {
    width: '100%',
    maxHeight: '90%',
    zIndex: 1,
  },
  sheetDesktop: {
    maxWidth: 530,
    borderRadius: 24,
  },
  sheetMobile: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 73,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  heading: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  closeButton: {
    width: 48,
    height: 48,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  searchWrap: {
    gap: 5,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 0,
  },
  searchLabel: {
    flexShrink: 1,
  },
  searchInput: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  scroll: {
    flexShrink: 1,
  },
  orderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  orderButton: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    paddingHorizontal: 2,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  orderText: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 17,
    paddingBottom: 24,
  },
  option: {
    width: '100%',
    minHeight: 48,
    minWidth: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  optionIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  optionLabel: {
    flexShrink: 1,
  },
  optionDetail: {
    flexShrink: 1,
  },
  noResults: {
    paddingHorizontal: 4,
    paddingVertical: 16,
  },
  allButton: {
    width: '100%',
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 17,
  },
  actionText: {
    textAlign: 'center',
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.72,
  },
  fontJakarta400: {
    fontFamily: 'Jakarta400',
  },
  fontJakarta600: {
    fontFamily: 'Jakarta600',
  },
  fontCaslon: {
    fontFamily: 'Caslon400',
  },
});
