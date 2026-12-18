import * as React from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import type { DraftRow117 } from '../quote/listDrafts117';
import { HomeGlyph117 } from './HomeGlyph117';

const LOTUS_PATH117 =
  'M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52';

const DAY117 = {
  ink: '#183551',
  muted: '#516173',
  gold: '#895d22',
  hairline: '#dcd6c9',
  alternate: 'rgba(24,53,81,0.035)',
} as const;

const NIGHT117 = {
  ink: '#f2e6d2',
  muted: '#c1cfce',
  gold: '#efc17b',
  hairline: '#556976',
  alternate: '#304452',
} as const;

function LotusThumb117({ gold }: { gold: string }) {
  return (
    <View style={styles.archShadow}>
      <View style={styles.arch}>
        <View style={[StyleSheet.absoluteFill, styles.fallback]}>
          <View style={styles.lotusWrap}>
            <Svg width="100%" height="100%" viewBox="0 0 52 54">
              <G
                transform="translate(26 0) scale(1 1)"
                stroke={gold}
                strokeWidth={1.5}
                fill="none"
              >
                <Path d={LOTUS_PATH117} />
              </G>
              <G
                transform="translate(26 0) scale(-1 1)"
                stroke={gold}
                strokeWidth={1.5}
                fill="none"
              >
                <Path d={LOTUS_PATH117} />
              </G>
            </Svg>
          </View>
        </View>
      </View>
    </View>
  );
}

export function DraftRows117(props: {
  resume: DraftRow117 | null;
  rest: readonly DraftRow117[];
  night: boolean;
  fonts: boolean;
  textScale: number;
  onPick: (id: string) => void;
}) {
  const { resume, rest, night, fonts, textScale, onPick } = props;
  const c = night ? NIGHT117 : DAY117;
  const isWeb = Platform.OS === 'web';
  const rawScale = Number.isFinite(textScale) && textScale > 0 ? textScale : 1;
  const scale = isWeb ? rawScale : 1;
  const viewport = useWindowDimensions();
  const enlarged = Math.max(rawScale, viewport.fontScale) >= 1.5;
  const allowFontScaling = !isWeb;
  const [focused, setFocused] = React.useState<string | null>(null);

  const jakarta400 = fonts ? 'Jakarta400' : undefined;
  const jakarta600 = fonts ? 'Jakarta600' : undefined;
  const caslon400 = fonts ? 'Caslon400' : undefined;

  const titleSize = (viewport.width >= 1160 ? 19.84 : viewport.width >= 480 ? 18.4 : 17.6) * scale;
  const titleLine = titleSize * 1.38;
  const labelSize = 14.4 * scale;
  const labelLine = 21.6 * scale;
  const detailSize = 13.68 * scale;
  const detailLine = 20.25 * scale;
  const statusSize = 13.6 * scale;
  const statusLine = statusSize * 1.5;

  const labelStyle = [
    styles.resumeLabel,
    {
      color: c.ink,
      fontFamily: jakarta600,
      fontSize: labelSize,
      lineHeight: labelLine,
    },
  ];

  const titleStyle = [
    styles.title,
    {
      color: c.ink,
      fontFamily: caslon400,
      fontSize: titleSize,
      lineHeight: titleLine,
    },
  ];

  const detailStyle = [
    styles.detail,
    {
      color: c.muted,
      fontFamily: jakarta400,
      fontSize: detailSize,
      lineHeight: detailLine,
    },
  ];

  const statusStyle = [
    styles.status,
    {
      color: c.muted,
      fontFamily: jakarta600,
      fontSize: statusSize,
      lineHeight: statusLine,
    },
  ];

  const focusRingStyle = [styles.focusRing, { borderColor: c.gold }];

  const showFocus = (key: string) =>
    focused === key ? (
      <View pointerEvents="none" style={focusRingStyle} />
    ) : null;

  return (
    <View>
      {resume ? (
        <View
          style={[
            styles.resumeBlock,
            { borderBottomColor: c.hairline },
          ]}
        >
          <Text
            allowFontScaling={allowFontScaling}
            style={labelStyle}
          >
            Retomar borrador
          </Text>
          <Pressable
            testID="draft-resume"
            accessibilityRole="button"
            accessibilityLabel={`Retomar borrador. ${resume.title}. ${resume.detail}`}
            focusable
            onPress={() => onPick(resume.id)}
            onFocus={() => setFocused('resume')}
            onBlur={() =>
              setFocused((prev) => (prev === 'resume' ? null : prev))
            }
            style={({ pressed }) => [
              styles.row,
              viewport.width >= 480 && { gap: 15 },
              enlarged && styles.rowStacked,
              pressed && styles.pressed,
            ]}
          >
            <LotusThumb117 gold={c.gold} />
            <View style={[styles.middle, enlarged && styles.middleStacked]}>
              <Text allowFontScaling={allowFontScaling} style={titleStyle}>
                {resume.title}
              </Text>
              <Text allowFontScaling={allowFontScaling} style={detailStyle}>
                {resume.detail}
              </Text>
            </View>
            <View
              style={[styles.trailing, enlarged && styles.trailingStacked]}
            >
              <HomeGlyph117 icon="next" color={c.ink} size={19} />
            </View>
            {showFocus('resume')}
          </Pressable>
        </View>
      ) : null}

      {rest.map((row, index) => {
        const key = `row-${row.id}`;
        const alternate = index % 2 === 0;
        return (
          <Pressable
            key={row.id}
            testID={`draft-row-${row.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${row.answer === 'accepted' ? (row.booked ? 'Con pedido' : 'Falta apartar') : row.answer === 'declined' ? 'No le interesó' : row.sent ? 'Por responder' : 'Borrador'}. ${row.title}. ${row.detail} · ${row.when}`}
            focusable
            onPress={() => onPick(row.id)}
            onFocus={() => setFocused(key)}
            onBlur={() => setFocused((prev) => (prev === key ? null : prev))}
            style={({ pressed }) => [
              styles.row,
              viewport.width >= 480 && { gap: 15 },
              enlarged && styles.rowStacked,
              {
                backgroundColor: alternate ? c.alternate : 'transparent',
              },
              pressed && styles.pressed,
            ]}
          >
            <LotusThumb117 gold={c.gold} />
            <View style={[styles.middle, enlarged && styles.middleStacked]}>
              <Text allowFontScaling={allowFontScaling} style={titleStyle}>
                {row.title}
              </Text>
              <Text allowFontScaling={allowFontScaling} style={detailStyle}>
                {`${row.detail} · ${row.when}`}
              </Text>
            </View>
            <View
              style={[styles.trailing, enlarged && styles.trailingStacked]}
            >
              <Text allowFontScaling={allowFontScaling} style={statusStyle}>
                {row.answer === 'accepted' ? (row.booked ? 'Con pedido' : 'Falta apartar') : row.answer === 'declined' ? 'No le interesó' : row.sent ? 'Por responder' : 'Borrador'}
              </Text>
            </View>
            {showFocus(key)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  resumeBlock: {
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  resumeLabel: {
    flexShrink: 1,
  },
  row: {
    minHeight: 104.5,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  pressed: {
    opacity: 0.82,
  },
  middle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  middleStacked: {
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: 'auto',
    alignSelf: 'stretch',
  },
  title: {
    flexShrink: 1,
  },
  detail: {
    marginTop: 4,
    flexShrink: 1,
  },
  trailing: {
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  trailingStacked: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  status: {
    flexShrink: 0,
  },
  archShadow: {
    width: 58,
    height: 72.5,
    flexShrink: 0,
    borderTopLeftRadius: 100,
    borderTopRightRadius: 100,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 3px 7px rgba(74,59,44,0.16)' }
      : { elevation: 2 }),
  },
  arch: {
    width: '100%',
    height: '100%',
    backgroundColor: '#efe5d8',
    borderWidth: 1,
    borderColor: '#fbf2e5',
    borderTopLeftRadius: 100,
    borderTopRightRadius: 100,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotusWrap: {
    width: 25,
    height: 26,
  },
  focusRing: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: 2,
    borderRadius: 10,
  },
});
