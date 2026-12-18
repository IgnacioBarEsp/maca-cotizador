import * as React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { G, Path, Svg } from 'react-native-svg';
import { HomeGlyph117 } from './HomeGlyph117';
import { safeHomePhoto117, type HomeLook117 } from './quoteHome117';
import type { BouquetChoice117 } from '../quote/secondBouquet117';
import { ui117 } from './EditorControls117';

const THUMB_FALLBACK117 = '#efe5d8';

type ThumbWebStyle117 = ImageStyle & ViewStyle;

const WEB_THUMB117 = (night: boolean): ThumbWebStyle117 | null =>
  Platform.OS === 'web'
    ? ({
        borderWidth: 0,
        boxShadow: night
          ? 'inset 0 0 0 1.5px #efd9af, inset 0 0 0 3px #21283177, 0 0 0 1px #17222c, 0 7px 15px -7px #0c141caa'
          : '0 0 0 2px #fffef9, 0 0 0 3px #80582829, 0 3px 5px #4b331b23, 0 9px 15px -7px #4e341e46',
      } as unknown as ThumbWebStyle117)
    : null;

function webFocusStyle117(color: string): ViewStyle | null {
  if (Platform.OS !== 'web') {
    return null;
  }

  return {
    outlineColor: color,
    outlineOffset: -2,
    outlineStyle: 'solid',
    outlineWidth: 2,
  } as unknown as ViewStyle;
}

function webUnderlineStyle117(color: string): TextStyle | null {
  if (Platform.OS !== 'web') {
    return null;
  }

  return {
    textDecorationColor: color,
    textDecorationThickness: 1,
    textUnderlineOffset: 4,
  } as unknown as TextStyle;
}

function groupThousands(integerText: string): string {
  return integerText.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatMoney(cents: number): string {
  const rounded = Math.round(cents);
  const whole = Math.floor(rounded / 100);
  const fraction = rounded % 100;
  const wholeText = groupThousands(String(whole));

  if (fraction === 0) {
    return `$${wholeText}`;
  }

  return `$${wholeText}.${String(fraction).padStart(2, '0')}`;
}

function typeMetrics(width: number): {
  nameSize: number;
  nameLine: number;
  detailSize: number;
  detailLine: number;
} {
  if (width <= 670) {
    return {
      nameSize: 17.6,
      nameLine: 24.28,
      detailSize: 13.68,
      detailLine: 20.25,
    };
  }

  if (width <= 1059) {
    return {
      nameSize: 18.4,
      nameLine: 25.39,
      detailSize: 14.08,
      detailLine: 20.84,
    };
  }

  return {
    nameSize: 19.84,
    nameLine: 27.38,
    detailSize: 14.72,
    detailLine: 21.78,
  };
}

function isModelChoice117(
  choice: BouquetChoice117,
): choice is BouquetChoice117 & { modelId: string } {
  return choice.modelId !== null;
}

export function SecondBouquet117({
  look,
  choices,
  onPick,
}: {
  look: HomeLook117;
  choices: readonly BouquetChoice117[];
  onPick: (choice: BouquetChoice117) => void;
}) {
  const ui = ui117(look);
  const metrics = typeMetrics(look.width);
  const rowGap = look.width <= 670 ? 12 : 15;
  const models = choices.filter(isModelChoice117);
  const blankChoice = choices.find((choice) => choice.modelId === null);

  const [failedPhotoUris, setFailedPhotoUris] = React.useState<Set<string>>(
    () => new Set(),
  );
  const [hoveredRow, setHoveredRow] = React.useState<number | null>(null);
  const [focusedRow, setFocusedRow] = React.useState<number | null>(null);
  const [blankHovered, setBlankHovered] = React.useState(false);
  const [blankFocused, setBlankFocused] = React.useState(false);

  const activeBackground = look.night ? '#314453' : '#18355108';

  return (
    <>
      {models.length > 0 ? (
        <View>
          {models.map((choice, index) => {
            const modelId = choice.modelId;
            const money =
              choice.priceCents === null ? null : formatMoney(choice.priceCents);
            const accessibilityLabel =
              money === null ? choice.name : `${choice.name} ${money}`;
            const approvedPhoto = safeHomePhoto117(choice.photo);
            const photoUri = approvedPhoto ? approvedPhoto : undefined;
            const photoFailed =
              photoUri !== undefined && failedPhotoUris.has(photoUri);
            const rowActive =
              hoveredRow === index ||
              focusedRow === index;

            return (
              <Pressable
                key={`${modelId}-${index}`}
                testID={`second-row-${modelId}`}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                onPress={() => {
                  onPick(choice);
                }}
                onHoverIn={() => {
                  setHoveredRow(index);
                }}
                onHoverOut={() => {
                  setHoveredRow((current) => (current === index ? null : current));
                }}
                onFocus={() => {
                  setFocusedRow(index);
                }}
                onBlur={() => {
                  setFocusedRow((current) => (current === index ? null : current));
                }}
                style={({ pressed }) => [
                  styles.row,
                  { gap: rowGap },
                  index > 0 ? [styles.rowBorder, { borderTopColor: ui.border }] : null,
                  pressed || rowActive ? { backgroundColor: activeBackground } : null,
                  focusedRow === index ? webFocusStyle117(ui.link) : null,
                ]}
              >
                {photoUri !== undefined && !photoFailed ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={[styles.thumb, WEB_THUMB117(look.night)]}
                    resizeMode="cover"
                    accessible={false}
                    onError={() => {
                      if (photoUri !== undefined) {
                        setFailedPhotoUris((current) => {
                          if (current.has(photoUri)) {
                            return current;
                          }

                          const next = new Set(current);
                          next.add(photoUri);
                          return next;
                        });
                      }
                    }}
                  />
                ) : (
                  <View
                    style={[
                      styles.thumb,
                      styles.thumbFallback,
                      WEB_THUMB117(look.night),
                    ]}
                  >
                    <Svg
                      width={24.94}
                      height={25.89}
                      viewBox="0 0 52 54"
                      fill="none"
                      stroke={look.night ? '#f2e6d2' : '#835a27'}
                      strokeWidth={1.5}
                    >
                      <G transform="translate(26 0) scale(1 1)">
                        <Path d="M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52" />
                      </G>
                      <G transform="translate(26 0) scale(-1 1)">
                        <Path d="M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52" />
                      </G>
                      <Path d="M26 17v21" />
                    </Svg>
                  </View>
                )}

                <View style={styles.center}>
                  <Text
                    allowFontScaling={ui.allow}
                    style={[
                      styles.name,
                      {
                        color: ui.ink,
                        fontFamily: ui.serif,
                        fontSize: ui.sz(metrics.nameSize),
                        lineHeight: ui.sz(metrics.nameLine),
                      },
                    ]}
                  >
                    {choice.name}
                  </Text>
                  {money !== null ? (
                    <Text
                      allowFontScaling={ui.allow}
                      style={[
                        styles.money,
                        {
                          color: ui.muted,
                          fontFamily: ui.body,
                          fontSize: ui.sz(metrics.detailSize),
                          lineHeight: ui.sz(metrics.detailLine),
                        },
                      ]}
                    >
                      {money}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.nextIcon}>
                  <HomeGlyph117 icon="next" size={19} color={ui.muted} />
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Pressable
        testID="second-blank"
        accessibilityRole="button"
        accessibilityLabel="Otra desde cero"
        onPress={() => {
          if (blankChoice !== undefined) {
            onPick(blankChoice);
          }
        }}
        onHoverIn={() => {
          setBlankHovered(true);
        }}
        onHoverOut={() => {
          setBlankHovered(false);
        }}
        onFocus={() => {
          setBlankFocused(true);
        }}
        onBlur={() => {
          setBlankFocused(false);
        }}
        style={({ pressed }) => [
          styles.blank,
          pressed || blankHovered || blankFocused
            ? { backgroundColor: activeBackground }
            : null,
          blankFocused ? webFocusStyle117(ui.link) : null,
        ]}
      >
        <View style={styles.blankContent}>
          <HomeGlyph117 icon="plus" size={22} color={ui.link} />
          <Text
            allowFontScaling={ui.allow}
            style={[
              styles.blankLabel,
              {
                color: ui.link,
                fontFamily: ui.semi,
                fontSize: ui.sz(15.04),
                lineHeight: ui.sz(21.81),
              },
              webUnderlineStyle117(ui.link),
            ]}
          >
            Otra desde cero
          </Text>
        </View>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    minHeight: 104.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  rowBorder: {
    borderTopWidth: 1,
  },
  thumb: {
    width: 58,
    height: 72.5,
    borderTopLeftRadius: 29,
    borderTopRightRadius: 29,
    borderBottomLeftRadius: 1.45,
    borderBottomRightRadius: 1.45,
    overflow: 'hidden',
    flexShrink: 0,
  },
  thumbFallback: {
    backgroundColor: THUMB_FALLBACK117,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  name: {
    flexShrink: 1,
  },
  money: {
    flexShrink: 1,
  },
  nextIcon: {
    flexShrink: 0,
  },
  blank: {
    width: '100%',
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blankContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  blankLabel: {
    flexShrink: 1,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
