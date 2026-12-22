import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { HomeLook117 } from './quoteHome117';

export type PaperTone118 = 'blanca' | 'verde' | 'kraft' | 'recibo';

type WebPaperStyle = ViewStyle & { backgroundImage?: string; boxShadow?: string };

const WOOD_DAY = 'linear-gradient(168deg,#cba36c,#b98f59)';
const WOOD_NIGHT = 'linear-gradient(168deg,#6f5636,#5b4529)';
const PAPER: Record<PaperTone118, { day: string; night: string; inkDay: string; inkNight: string; linesDay: string; linesNight: string }> = {
  blanca: {
    day: '#fffefa',
    night: '#1f2b35',
    inkDay: '#183551',
    inkNight: '#f2e6d2',
    linesDay:
      'linear-gradient(transparent 51px,rgba(196,64,64,.42) 51px 53px,transparent 53px),repeating-linear-gradient(180deg,transparent 0 30px,rgba(60,100,160,.09) 30px 31px)',
    linesNight: 'repeating-linear-gradient(180deg,transparent 0 30px,rgba(160,190,230,.12) 30px 31px)',
  },
  verde: {
    day: '#f1f5e4',
    night: '#1e2e28',
    inkDay: '#203a2a',
    inkNight: '#e8f0dc',
    linesDay:
      'linear-gradient(90deg,transparent calc(100% - 104px),rgba(70,130,80,.22) calc(100% - 104px) calc(100% - 103px),transparent calc(100% - 103px) calc(100% - 52px),rgba(70,130,80,.22) calc(100% - 52px) calc(100% - 51px),transparent calc(100% - 51px)),repeating-linear-gradient(180deg,transparent 0 26px,rgba(70,130,80,.13) 26px 27px)',
    linesNight: 'repeating-linear-gradient(180deg,transparent 0 26px,rgba(170,205,160,.12) 26px 27px)',
  },
  kraft: {
    day: '#ecd9b6',
    night: '#33291d',
    inkDay: '#2e2213',
    inkNight: '#f2e6d2',
    linesDay:
      'repeating-linear-gradient(115deg,rgba(255,255,255,.06) 0 2px,transparent 2px 9px),radial-gradient(circle at 23% 37%,rgba(84,56,28,.08) 0 1px,transparent 1.5px)',
    linesNight: 'repeating-linear-gradient(115deg,rgba(255,255,255,.025) 0 2px,transparent 2px 9px)',
  },
  recibo: {
    day: '#fffdf6',
    night: '#24303a',
    inkDay: '#183551',
    inkNight: '#f2e6d2',
    linesDay: 'radial-gradient(circle at 20% 30%,rgba(120,100,70,.05) 0 1px,transparent 1.5px)',
    linesNight: 'none',
  },
};

export function paperTone118(look: HomeLook117, tone: PaperTone118): { paper: string; ink: string; muted: string; hairline: string } {
  const p = PAPER[tone];
  const ink = look.night ? p.inkNight : p.inkDay;
  return {
    paper: look.night ? p.night : p.day,
    ink,
    muted: tone === 'kraft' && !look.night ? '#56432b' : look.night ? '#c6c0b2' : '#5a6570',
    hairline: tone === 'kraft' && !look.night ? 'rgba(90,60,25,.25)' : look.night ? 'rgba(242,230,210,.2)' : 'rgba(60,50,40,.18)',
  };
}

export function PaperTablita118({
  look,
  tone,
  step,
  testID,
  children,
  style,
  compact = false,
}: {
  look: HomeLook117;
  tone: PaperTone118;
  step?: number;
  testID?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const web = Platform.OS === 'web';
  const palette = PAPER[tone];
  const width = look.width;
  const phone = width <= 670;
  const wood: WebPaperStyle = web
    ? {
        backgroundImage: look.night ? WOOD_NIGHT : WOOD_DAY,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.28), inset 0 -2px 0 rgba(60,35,10,.22), 0 16px 28px -20px rgba(40,25,10,.6)',
      }
    : { backgroundColor: look.night ? '#5b4529' : '#b98f59' };
  const paperWeb: WebPaperStyle = web
    ? {
        backgroundColor: look.night ? palette.night : palette.day,
        backgroundImage: look.night ? palette.linesNight : palette.linesDay,
        boxShadow: '0 1px 1px rgba(0,0,0,.12), 0 8px 14px -10px rgba(0,0,0,.4)',
      }
    : { backgroundColor: look.night ? palette.night : palette.day };

  return (
    <View
      testID={testID}
      style={[
        styles.board,
        compact ? { paddingTop: 12, borderRadius: 10 } : null,
        {
          marginHorizontal: phone ? -5 : 0,
          marginTop: compact ? 14 : step !== undefined ? 26 : 20,
          paddingHorizontal: compact ? 7 : phone ? 9 : 11,
          paddingBottom: compact ? 7 : 11,
        },
        wood,
        style,
      ]}
    >
      {compact ? null : (
        <View pointerEvents="none" style={styles.clip}>
          <View style={[styles.clipLoop, { borderColor: look.night ? '#9aa1a8' : '#8b929a' }]} />
          <View style={styles.clipBar} />
        </View>
      )}
      {step !== undefined ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.seal, compact ? { top: -13, left: 10, width: 34, height: 34, borderRadius: 17 } : null, look.night ? styles.sealNight : styles.sealDay]}
        >
          <Text style={[styles.sealText, compact ? { fontSize: 18, lineHeight: 21 } : null, look.night ? { color: '#ef9a80' } : { color: '#a3402a' }]}>{step}</Text>
        </View>
      ) : null}
      <View
        style={[
          styles.sheet,
          compact
            ? { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 10 }
            : { paddingHorizontal: phone ? 13 : 18, paddingTop: phone ? 13 : 17, paddingBottom: phone ? 14 : 18 },
          paperWeb,
        ]}
      >
        <View style={{ gap: 12, minWidth: 0 }}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    position: 'relative',
    width: '100%',
    maxWidth: '100%',
    borderRadius: 14,
    paddingTop: 22,
  },
  clip: {
    position: 'absolute',
    zIndex: 4,
    left: '50%',
    top: -15,
    width: 100,
    height: 29,
    marginLeft: -50,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  clipLoop: {
    position: 'absolute',
    top: 0,
    width: 46,
    height: 15,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  clipBar: {
    position: 'absolute',
    bottom: 0,
    width: 100,
    height: 19,
    borderRadius: 7,
    backgroundColor: '#b0b7be',
    borderWidth: 1,
    borderColor: '#7d858d',
  },
  seal: {
    position: 'absolute',
    zIndex: 5,
    left: 12,
    top: -14,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-10deg' }],
  },
  sealDay: {
    backgroundColor: '#fbf4e6',
    borderWidth: 2,
    borderColor: '#a3402a',
    boxShadow: 'inset 0 0 0 2px #fbf4e6, inset 0 0 0 3px #a3402a, 0 2px 4px rgba(60,35,10,.35)',
  },
  sealNight: {
    backgroundColor: '#2a2420',
    borderWidth: 2,
    borderColor: '#ef9a80',
  },
  sealText: {
    fontFamily: 'Caslon400',
    fontStyle: 'italic',
    fontWeight: '700',
    fontSize: 21,
    lineHeight: 24,
  },
  sheet: {
    position: 'relative',
    borderRadius: 4,
    overflow: 'hidden',
    minWidth: 0,
  },
});
