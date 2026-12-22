import { useState } from 'react';
import { useFonts } from 'expo-font';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
  useWindowDimensions,
} from 'react-native';
import { BudgetResults117 } from './BudgetResults117';
import { HomeGlyph117 } from './HomeGlyph117';
import { budgetView117, mxn117 } from './budgetPanel117';
import type { BudgetData117, BudgetOpen117 } from './budgetPanel117';
import type { HomeLook117 } from './quoteHome117';

const LIGHT = {
  ink: '#183551',
  muted: '#516173',
  link: '#204766',
  accent: '#784912',
  green: '#286048',
  border: '#dcd6c9',
};

const NIGHT = {
  ink: '#f2e6d2',
  muted: '#c1cfce',
  link: '#c9dfec',
  accent: '#efc17b',
  green: '#a7d8bf',
  border: '#556976',
};

const PRESETS: readonly number[] = [400, 600, 800, 1200];
const LABEL = '¿Cuánto quiere gastar? · MXN';
const START_LABEL = 'Armar desde cero con este monto';
const OTHER_LABEL = 'Otro monto';

type BudgetScreenInnerProps117 = {
  data: BudgetData117;
  look: HomeLook117;
  onOpen: BudgetOpen117;
};

export function BudgetScreen117({
  data,
  night,
  textScale,
  onOpen,
}: {
  data: BudgetData117;
  night: boolean;
  textScale?: number;
  onOpen: BudgetOpen117;
}) {
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const { width, fontScale } = useWindowDimensions();
  const requestedScale =
    Platform.OS === 'web' ? textScale ?? 1 : fontScale;
  const scale = Number.isFinite(requestedScale)
    ? Math.min(2, Math.max(1, requestedScale))
    : 1;
  const look: HomeLook117 = { night, width, scale, fonts: fontsLoaded };
  const content = (
    <BudgetScreenInner117
      key={JSON.stringify([data.sessionKey, data.workshop])}
      data={data}
      look={look}
      onOpen={onOpen}
    />
  );
  return content;
}

function BudgetScreenInner117({
  data,
  look,
  onOpen,
}: BudgetScreenInnerProps117) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState<string | null>(null);
  const isWeb = Platform.OS === 'web';
  const allowFontScaling = !isWeb;
  const { width, scale, night, fonts } = look;
  const phone = width <= 670;
  const dense = width >= 1060;
  const sz = (value: number) => (isWeb ? value * scale : value);
  const headingFont = fonts ? 'Caslon400' : undefined;
  const semiFont = fonts ? 'Jakarta600' : undefined;
  const bodyFont = fonts ? 'Jakarta400' : undefined;
  const colors = night ? NIGHT : LIGHT;
  const presetWebText: TextStyle & { textUnderlineOffset?: string } = isWeb
    ? { textUnderlineOffset: '6px' }
    : {};
  const view = budgetView117(data, text);
  const startDisabled =
    !data.workshop.trim() ||
    !data.sessionKey.trim() ||
    (text.trim() !== '' && view.amountCents == null);
  const titleSize = phone ? 30.56 : dense ? 43.52 : 33.28;
  const titleLineHeight = titleSize * 1.22;
  const contentWidth = Math.max(0, Math.min(width - 40, 760));
  const ring = (id: string) =>
    isWeb && focused === id
      ? [
          styles.focus,
          night
            ? { outlineColor: colors.accent, outlineWidth: 3 }
            : { outlineColor: colors.link },
        ]
      : null;

  const handleStart = () => {
    if (!data.workshop?.trim() || !data.sessionKey?.trim()) {
      return;
    }
    const fresh = budgetView117(data, text);
    if (text.trim() !== '' && fresh.amountCents == null) {
      return;
    }
    onOpen({
      kind: 'start',
      workshop: data.workshop,
      amountCents: fresh.amountCents,
    });
  };

  return (
    <ScrollView
      testID="budget-scroll"
      style={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View
        testID="budget-body"
        style={[
          styles.body,
          {
            width: contentWidth,
            paddingTop: 20,
            paddingBottom: 70,
          },
        ]}
      >
        <Pressable
          testID="budget-back"
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => onOpen({ kind: 'back' })}
          onFocus={() => setFocused('back')}
          onBlur={() => setFocused(null)}
          style={[
            styles.back,
            { marginBottom: phone ? 4 : 10 },
            ring('back'),
          ]}
        >
          <View style={styles.rotate}>
            <HomeGlyph117 icon="arrow" color={colors.link} size={18} />
          </View>
          <Text
            allowFontScaling={allowFontScaling}
            style={[
              styles.backText,
              {
                color: colors.link,
                fontFamily: semiFont,
                fontSize: sz(14.72),
                lineHeight: sz(19.13),
              },
            ]}
          >
            Volver
          </Text>
        </Pressable>

        <Text
          accessibilityRole="header"
          allowFontScaling={allowFontScaling}
          style={[
            styles.title,
            {
              color: colors.ink,
              fontFamily: headingFont,
              fontSize: sz(titleSize),
              lineHeight: sz(titleLineHeight),
              marginBottom: phone ? 16 : dense ? 28 : 20,
            },
          ]}
        >
          Por monto
        </Text>

        <View
          testID="budget-panel"
          style={[styles.panel, { gap: phone ? 16 : 18 }]}
        >
          <View>
            <Text
              allowFontScaling={allowFontScaling}
              style={[
                styles.label,
                {
                  color: colors.ink,
                  fontFamily: semiFont,
                  fontSize: sz(14.4),
                  lineHeight: sz(21.6),
                },
              ]}
            >
              {LABEL}
            </Text>
            <TextInput
              testID="budget-input"
              value={text}
              onChangeText={setText}
              placeholder="Ej. 650"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              allowFontScaling={allowFontScaling}
              accessibilityLabel={LABEL}
              onFocus={() => setFocused('input')}
              onBlur={() => setFocused(null)}
              style={[
                styles.input,
                {
                  borderColor: night ? '#90a2aa' : '#75828d',
                  backgroundColor: night
                    ? '#1c2c38'
                    : 'rgba(255,254,250,0.61)',
                  color: colors.ink,
                  fontFamily: bodyFont,
                  fontSize: sz(16),
                  lineHeight: sz(24),
                },
                ring('input'),
              ]}
            />
          </View>

          <View style={styles.presets}>
            <Pressable
              testID="budget-other"
              accessibilityRole="button"
              accessibilityLabel={OTHER_LABEL}
              onPress={() => setText('')}
              style={[styles.preset, ring('other')]}
            >
              <Text
                allowFontScaling={allowFontScaling}
                style={[
                  styles.presetText,
                  presetWebText,
                  {
                    color: night ? colors.muted : '#324f67',
                    fontFamily: headingFont,
                    fontSize: sz(16.64),
                    lineHeight: sz(21),
                  },
                ]}
              >
                {OTHER_LABEL}
              </Text>
            </Pressable>
            {PRESETS.map((pesos) => {
              const cents = pesos * 100;
              const label = mxn117(cents);
              const selected = view.amountCents === cents;
              const id = `preset-${pesos}`;
              return (
                <Pressable
                  key={pesos}
                  testID={`budget-${pesos}`}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  {...(isWeb
                    ? { 'aria-pressed': selected }
                    : { accessibilityState: { selected } })}
                  onPress={() => setText(String(pesos))}
                  onFocus={() => setFocused(id)}
                  onBlur={() => setFocused(null)}
                  style={[styles.preset, ring(id)]}
                >
                  <Text
                    allowFontScaling={allowFontScaling}
                    style={[
                      styles.presetText,
                      presetWebText,
                      {
                        color: selected ? colors.accent : night ? colors.muted : '#324f67',
                        fontFamily: headingFont,
                        fontSize: sz(18.08),
                        lineHeight: sz(22),
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View
            style={[styles.hairline, { backgroundColor: colors.border }]}
          />

          <BudgetResults117
            look={look}
            data={data}
            view={view}
            text={text}
            onOpen={onOpen}
          />

          <Pressable
            testID="budget-start"
            accessibilityRole="button"
            accessibilityLabel={view.amountCents !== null ? `Armar uno desde cero con ${mxn117(view.amountCents)}` : START_LABEL}
            accessibilityState={{ disabled: startDisabled }}
            disabled={startDisabled}
            onPress={handleStart}
            onFocus={() => setFocused('start')}
            onBlur={() => setFocused(null)}
            style={[
              styles.startLink,
              ring('start'),
              startDisabled ? { opacity: 0.5 } : null,
            ]}
          >
            <View style={{ flexShrink: 0 }}>
              <HomeGlyph117 icon="plus" color={colors.link} size={18} />
            </View>
            <Text
              allowFontScaling={allowFontScaling}
              style={[
                styles.startText,
                {
                  color: colors.link,
                  fontFamily: semiFont,
                  fontSize: sz(14.72),
                  lineHeight: sz(19.13),
                },
              ]}
            >
              {view.amountCents !== null ? `Armar uno desde cero con ${mxn117(view.amountCents)}` : START_LABEL}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  body: {
    alignSelf: 'center',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 48,
    columnGap: 6,
  },
  rotate: {
    transform: [{ rotate: '180deg' }],
  },
  backText: {
    flexShrink: 1,
  },
  title: {
    flexShrink: 1,
  },
  panel: {
    width: '100%',
  },
  label: {
    marginBottom: 6,
    flexShrink: 1,
  },
  input: {
    width: '100%',
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 4,
    padding: 12,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 4,
    alignItems: 'center',
  },
  preset: {
    minWidth: 48,
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  presetText: {
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  hairline: {
    width: '100%',
    height: 1,
  },
  startLink: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    maxWidth: '100%',
    columnGap: 8,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  startText: {
    flexShrink: 1,
    textAlign: 'center',
  },
  focus: {
    outlineStyle: 'solid',
    outlineWidth: 2,
    outlineOffset: 2,
  },
});
